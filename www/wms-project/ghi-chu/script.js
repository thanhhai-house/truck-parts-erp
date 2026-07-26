// Thay đổi đường dẫn import này trỏ đúng vào file cấu hình DB chung của bạn
import { supabase } from '../chung/supabase-config.js';

// Khởi tạo các DOM elements
const titleInput = document.getElementById('titleInput');
const contentInput = document.getElementById('contentInput');
const typeSelect = document.getElementById('typeSelect');
const saveBtn = document.getElementById('saveBtn');
const boardList = document.getElementById('boardList');
const loading = document.getElementById('loading');
const tabBtns = document.querySelectorAll('.tab-btn');

let currentData = [];

// Hàm load dữ liệu từ Supabase
async function fetchBoardData() {
    loading.classList.remove('hidden');
    boardList.innerHTML = '';
    
    try {
        const { data, error } = await supabase
            .from('notes_board')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        currentData = data;
        renderList('all'); // Mặc định hiển thị tất cả
    } catch (error) {
        console.error('Lỗi lấy dữ liệu:', error);
        boardList.innerHTML = '<p style="color: red;">Không thể tải dữ liệu bảng tin.</p>';
    } finally {
        loading.classList.add('hidden');
    }
}

// Hàm hiển thị danh sách ra màn hình
function renderList(filterType) {
    boardList.innerHTML = '';
    
    const filteredData = currentData.filter(item => filterType === 'all' || item.type === filterType);
    
    if (filteredData.length === 0) {
        boardList.innerHTML = '<p style="color: #666; font-style: italic;">Chưa có dữ liệu.</p>';
        return;
    }

    filteredData.forEach(item => {
        const isAnnouncement = item.type === 'announcement';
        const cardClass = isAnnouncement ? 'card-announcement' : 'card-note';
        const badgeClass = isAnnouncement ? 'badge-announcement' : 'badge-note';
        const typeLabel = isAnnouncement ? '📣 Thông báo' : '📝 Ghi chú';
        
        const dateObj = new Date(item.created_at);
        const dateStr = dateObj.toLocaleDateString('vi-VN') + ' ' + dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

        const cardHTML = `
            <div class="card ${cardClass}">
                <div class="card-header">
                    <span class="card-badge ${badgeClass}">${typeLabel}</span>
                    <span>${dateStr}</span>
                </div>
                <div class="card-title">${item.title}</div>
                <div class="card-content">${item.content}</div>
            </div>
        `;
        boardList.insertAdjacentHTML('beforeend', cardHTML);
    });
}

// Hàm lưu dữ liệu mới vào Supabase
async function saveNote() {
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const type = typeSelect.value;

    if (!title || !content) {
        alert("Vui lòng nhập đầy đủ tiêu đề và nội dung!");
        return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Đang lưu...';

    try {
        const { error } = await supabase
            .from('notes_board')
            .insert([{ title: title, content: content, type: type }]);

        if (error) throw error;

        // Reset form
        titleInput.value = '';
        contentInput.value = '';
        
        // Tải lại dữ liệu
        fetchBoardData();
        
    } catch (error) {
        console.error('Lỗi lưu dữ liệu:', error);
        alert('Có lỗi xảy ra khi lưu. Vui lòng thử lại!');
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Đăng & Lưu';
    }
}

// Gắn sự kiện
saveBtn.addEventListener('click', saveNote);

tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        tabBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        const filter = e.target.getAttribute('data-filter');
        renderList(filter);
    });
});

// Chạy lần đầu khi mở trang
document.addEventListener('DOMContentLoaded', fetchBoardData);