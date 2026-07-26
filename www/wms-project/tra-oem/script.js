import { supabase } from '../chung/supabase-config.js';

let oemData = [];

// Danh sách 24 hãng với key (trùng DB) và label hiển thị
const brandConfig = {
    donaldson: "Donaldson", wixfilter: "Wixfilter", misinbo: "Misinbo", sakura: "Sakura",
    baldwin: "Baldwin", mann_filter: "Man-Filter", sunfil: "Sunfil", toyota: "Toyota",
    mitsubishi: "Mitsubishi", fleetguard: "Fleetguard", volvo: "Volvo Gen.", hyundai: "Hyundai",
    kia: "Kia Gen.", yuchai: "Yuchai", weichai: "Weichai", sinotruk: "Sinotruk",
    faw: "FAW", dongfeng: "Dongfeng", foton: "Foton", cummins: "Cummins",
    caterpillar: "Caterpillar", komatsu: "Komatsu", hino: "Hino Gen.", isuzu: "Isuzu Gen."
};

async function fetchOemData() {
    const { data, error } = await supabase.from('oem_quoc_te').select('*');
    if (error) console.error(error);
    oemData = data || [];
}

document.getElementById('search-oem').addEventListener('input', (e) => {
    const keyword = e.target.value.toLowerCase().trim();
    const container = document.getElementById('oem-results-container');

    if (keyword.length < 2) {
        return container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #6b7280;">Gõ ít nhất 2 ký tự để tra cứu...</div>`;
    }

    // Quét toàn bộ các cột để tìm từ khóa
    const searchKeys = ['ma_goc', 'thuong_hieu_goc', ...Object.keys(brandConfig)];
    const results = oemData.filter(item => {
        return searchKeys.some(key => item[key] && item[key].toLowerCase().includes(keyword));
    });

    if (results.length === 0) {
        return container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: #ef4444; padding: 20px; font-weight: bold;">Không tìm thấy kết quả thay thế nào!</div>`;
    }

    // Render ra dạng Card thông minh
    container.innerHTML = results.map(p => {
        let brandsHtml = '';
        
        // Quét 24 hãng, hãng nào có dữ liệu mới in ra
        Object.keys(brandConfig).forEach(key => {
            if (p[key] && p[key].trim() !== '') {
                // Tách nhiều mã bằng dấu phẩy và tạo thẻ Chip xanh
                const codesArray = p[key].split(',').map(code => code.trim()).filter(code => code !== '');
                const chipsHtml = codesArray.map(c => `<span class="code-chip">${c}</span>`).join('');
                
                brandsHtml += `
                <div class="brand-line">
                    <span class="brand-name">${brandConfig[key]}</span>
                    <div class="brand-codes">${chipsHtml}</div>
                </div>`;
            }
        });

        return `
        <div class="oem-card">
            <div class="oem-card-header">
                <h3>${p.ma_goc}</h3>
                <p>${p.thuong_hieu_goc || 'Không rõ hãng'} - ${p.loai_loc || 'Chưa phân loại'}</p>
            </div>
            <div class="cross-brands">
                ${brandsHtml || '<i style="color:gray; font-size:13px;">Chưa cập nhật mã thay thế</i>'}
            </div>
        </div>`;
    }).join('');
});

// Điều khiển Modal
document.getElementById('btn-open-modal').addEventListener('click', () => document.getElementById('add-modal').classList.remove('hidden'));
document.getElementById('btn-close-modal').addEventListener('click', () => document.getElementById('add-modal').classList.add('hidden'));

// Lưu dữ liệu vào 25 cột
document.getElementById('form-add-oem').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.querySelector('#form-add-oem button');
    btn.disabled = true; btn.textContent = "Đang lưu...";

    let payload = {
        ma_goc: document.getElementById('add_ma_goc').value.trim(),
        thuong_hieu_goc: document.getElementById('add_thuong_hieu').value.trim(),
        loai_loc: document.getElementById('add_loai').value.trim()
    };

    // Lặp để lấy dữ liệu 24 hãng cho gọn code
    Object.keys(brandConfig).forEach(key => {
        payload[key] = document.getElementById(`add_${key}`).value.trim();
    });

    const { error } = await supabase.from('oem_quoc_te').insert([payload]);

    if (error) {
        alert("Lỗi khi lưu: " + error.message);
    } else {
        document.getElementById('form-add-oem').reset();
        document.getElementById('add-modal').classList.add('hidden');
        await fetchOemData(); 
        alert("Đã lưu bộ liên kết mã thành công!");
    }
    btn.disabled = false; btn.textContent = "💾 Lưu Dữ Liệu Lọc";
});

document.addEventListener("DOMContentLoaded", fetchOemData);