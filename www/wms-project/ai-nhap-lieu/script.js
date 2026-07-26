import { supabase } from '../chung/supabase-config.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
const apiKey = document.getElementById("gemini-api-key").value;
let pendingData = []; 

// 1. Giao diện tải file
document.getElementById('pdf-file').addEventListener('change', function(e) {
    const fileName = e.target.files[0] ? e.target.files[0].name : "Kéo thả file hoặc Click để chọn PDF";
    document.getElementById('file-name-display').innerHTML = `📄 <b style="color: #8b5cf6;">${fileName}</b>`;
});

// 2. Hàm trích xuất Text PDF
async function extractTextFromPDF(file) {
    if (!window.pdfjsLib) throw new Error("Không tìm thấy thư viện PDF.js!");

    const arrayBuffer = await file.arrayBuffer();
    const typedarray = new Uint8Array(arrayBuffer);
    const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += `[Trang ${i}]\n${pageText}\n\n`;
    }
    
    if (!fullText.trim()) throw new Error("File PDF này không có text để quét.");
    return fullText;
}

// 3. Xử lý Bóc tách bằng AI
document.getElementById('btn-process').addEventListener('click', async () => {
    const apiKey = document.getElementById('gemini-api-key').value.trim();
    const fileInput = document.getElementById('pdf-file');
    const promptInput = document.getElementById('ai-prompt').value.trim();
    const filterBrands = document.getElementById('filter-brands').value.trim(); // Lấy hãng lọc từ web
    
    if (!apiKey) return alert("⚠️ Vui lòng nhập API Key!");
    if (!fileInput.files.length) return alert("⚠️ Vui lòng chọn 1 file PDF!");

    const file = fileInput.files[0];
    const btn = document.getElementById('btn-process');
    const statusMsg = document.getElementById('ai-status');
    const rawTextDiv = document.getElementById('ai-raw-text');
    const table = document.getElementById('ai-result-table');
    const btnSaveDb = document.getElementById('btn-save-db');

    btn.disabled = true;
    statusMsg.classList.remove('hidden');
    rawTextDiv.textContent = "";
    table.classList.add('hidden');
    btnSaveDb.classList.add('hidden');
    pendingData = [];

    try {
        statusMsg.textContent = "⏳ Bước 1: Đang trích xuất văn bản từ PDF...";
        const extractedText = await extractTextFromPDF(file);
        const safeText = extractedText.substring(0, 50000); 

        statusMsg.textContent = "⏳ Bước 2: AI đang phân tích dữ liệu...";
        
        // Lắp ghép hãng lọc vào prompt
        const fullPrompt = `
            ${promptInput}
            
            LƯU Ý QUAN TRỌNG: 
            - Trả về KẾT QUẢ DUY NHẤT là một mảng JSON thuần túy.
            - Không giải thích, không bọc markdown.
            - BẮT BUỘC dùng các key sau cho mỗi object: ma_goc, thuong_hieu_goc, loai_loc, ${filterBrands}.
            - Đặt tên key viết thường, thay khoảng trắng bằng dấu gạch dưới (VD: mann filter -> mann_filter). Nếu hãng nào không có mã thay thế thì để rỗng "".
            
            DỮ LIỆU TỪ CATALOGUE:
            ${safeText}
        `;

        const genAI = new GoogleGenerativeAI(apiKey);
        const modelsToTry = [
            "gemini-3.5-flash", 
            "gemini-3.1-flash-lite", 
            "gemini-2.5-flash", 
            "gemini-2.0-flash",
            "gemini-flash"
        ];
        
        let aiText = "";
        let isSuccess = false;
        let lastErrorMsg = "";

        for (const modelName of modelsToTry) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent(fullPrompt);
                aiText = result.response.text();
                isSuccess = true;
                break;
            } catch (err) {
                lastErrorMsg = err.message;
            }
        }

        if (!isSuccess) {
            throw new Error(`Google từ chối tất cả Model. Lỗi: ${lastErrorMsg}`);
        }
        
        try {
            const cleanText = aiText.replace(/```json/g, '').replace(/```/g, '').trim();
            const jsonData = JSON.parse(cleanText);
            
            if (Array.isArray(jsonData) && jsonData.length > 0) {
                pendingData = jsonData; 
                renderTable(jsonData);
                rawTextDiv.classList.add('hidden');
                table.classList.remove('hidden');
                btnSaveDb.classList.remove('hidden'); 
                statusMsg.textContent = "✅ Xong! Vui lòng kiểm tra lại bảng dữ liệu.";
            } else {
                rawTextDiv.textContent = aiText;
                rawTextDiv.classList.remove('hidden');
            }
        } catch (e) {
            rawTextDiv.textContent = "AI trả lời không đúng chuẩn JSON. Kết quả thô:\n\n" + aiText;
            rawTextDiv.classList.remove('hidden');
        }

    } catch (error) {
        console.error("Lỗi chi tiết:", error);
        rawTextDiv.innerHTML = `<span style="color: red;"><b>❌ LỖI:</b> ${error.message}</span>`;
        rawTextDiv.classList.remove('hidden');
        statusMsg.classList.add('hidden');
    }

    btn.disabled = false;
    setTimeout(() => { if(!pendingData.length) statusMsg.classList.add('hidden'); }, 3000);
});

// 4. Lưu Database kèm tính năng TỰ ĐỘNG TẠO CỘT
document.getElementById('btn-save-db').addEventListener('click', async () => {
    if (pendingData.length === 0) return;
    if (!confirm(`Bạn có chắc chắn muốn lưu ${pendingData.length} mã lọc này vào Bảng Ma trận OEM?`)) return;
    
    const btnSave = document.getElementById('btn-save-db');
    btnSave.textContent = "⏳ Đang tạo cột & đẩy lên Supabase...";
    btnSave.disabled = true;

    try {
        const columns = Object.keys(pendingData[0]);

        // Kích hoạt hàm SQL tự động tạo cột trên Supabase
        for (const col of columns) {
            if (!col || col.trim() === '') continue;
            let safeColName = col.toLowerCase().replace(/\s+/g, '_');

            await supabase.rpc('add_column_if_not_exists', {
                table_name: 'oem_quoc_te',
                column_name: safeColName
            });
        }

        // Đẩy dữ liệu vào
        const { data, error } = await supabase.from('oem_quoc_te').insert(pendingData);
        if (error) throw error;

        alert(`✅ Tuyệt vời! Đã nạp thành công ${pendingData.length} dòng dữ liệu vào hệ thống!`);
        btnSave.classList.add('hidden'); 
    } catch (err) {
        alert("❌ Lỗi khi lưu vào Database: " + err.message);
    }
    
    btnSave.textContent = "💾 Lưu tất cả vào Ma Trận OEM";
    btnSave.disabled = false;
});

// Hàm vẽ bảng
function renderTable(dataArray) {
    const thead = document.getElementById('ai-table-head');
    const tbody = document.getElementById('ai-table-body');
    const keys = Object.keys(dataArray[0]);
    
    thead.innerHTML = keys.map(key => `<th>${key.toUpperCase().replace(/_/g, ' ')}</th>`).join('');
    
    tbody.innerHTML = dataArray.map(row => {
        return `<tr>${keys.map(key => `<td>${row[key] !== undefined && row[key] !== null ? row[key] : '-'}</td>`).join('')}</tr>`;
    }).join('');
}