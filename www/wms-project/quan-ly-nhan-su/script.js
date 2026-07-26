import { supabase } from '../chung/supabase-config.js';

// ==========================================
// 1. BẢO MẬT: CHẶN TRUY CẬP NẾU KHÔNG PHẢI ADMIN
// ==========================================
const userData = JSON.parse(localStorage.getItem('wms_user'));
if (!userData || !userData.chi_tiet_quyen || !userData.chi_tiet_quyen.includes('admin')) {
    alert("⛔ TRUY CẬP BỊ TỪ CHỐI!\nBạn không có quyền quản trị để vào trang này.");
    window.location.href = '../home/index.html'; // Đá văng về trang chủ
}

// Từ điển dịch mã quyền sang tiếng Việt để hiển thị cho đẹp
const quyenDictionary = {
    'xem_kho': 'Xem kho',
    'nhap_xuat': 'Nhập/Xuất',
    'nhiem_vu': 'Nhiệm vụ',
    'tra_ma': 'Tra mã',
    'ghi_chu': 'Ghi chú',
    'admin': '👑 ADMIN'
};

// ==========================================
// 2. KÉO DỮ LIỆU TÀI KHOẢN TỪ SUPABASE
// ==========================================
async function fetchUsers() {
    const { data, error } = await supabase.from('tai_khoan').select('*').order('id', { ascending: true });
    if (error) {
        console.error("Lỗi lấy dữ liệu tài khoản:", error);
        return;
    }

    const tbody = document.getElementById('user-table-body');
    tbody.innerHTML = data.map(user => {
        
        // Render nhóm chức danh
        let roleBadge = `<span class="badge badge-role">${user.ten_quyen}</span>`;
        if (user.chi_tiet_quyen.includes('admin')) {
            roleBadge = `<span class="badge badge-admin">Quản Trị Viên</span>`;
        }

        // Render các quyền chi tiết từ mảng JSON
        const permBadges = user.chi_tiet_quyen.map(q => {
            const tenQuyen = quyenDictionary[q] || q;
            return `<span class="badge badge-perm">${tenQuyen}</span>`;
        }).join('');

        // Không cho phép Admin tự xóa chính mình
        const btnDelete = user.ten_dang_nhap === userData.ten_dang_nhap 
            ? `<span class="text-muted" style="font-size:12px;">(Bạn)</span>` 
            : `<button class="btn-delete" onclick="deleteUser('${user.id}', '${user.ten_dang_nhap}')">Xóa</button>`;

        return `
        <tr>
            <td style="font-weight: 600;">${user.ho_ten}</td>
            <td style="color: #3b82f6; font-weight: 500;">${user.ten_dang_nhap}</td>
            <td>${roleBadge}</td>
            <td>${permBadges}</td>
            <td class="text-center">${btnDelete}</td>
        </tr>`;
    }).join('');
}

// ==========================================
// 3. THAO TÁC XÓA TÀI KHOẢN
// ==========================================
window.deleteUser = async function(id, username) {
    if(!confirm(`CẢNH BÁO: Bạn có chắc chắn muốn XÓA VĨNH VIỄN tài khoản "${username}" không?`)) return;
    
    const { error } = await supabase.from('tai_khoan').delete().eq('id', id);
    if (error) {
        alert("Lỗi khi xóa tài khoản!");
    } else {
        fetchUsers();
    }
}

// ==========================================
// 4. THAO TÁC TẠO TÀI KHOẢN & CẤP QUYỀN
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    fetchUsers(); // Tải danh sách khi mở trang

    const modal = document.getElementById('user-modal');
    document.getElementById('btn-open-modal').addEventListener('click', () => modal.classList.remove('hidden'));
    document.getElementById('btn-cancel').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('add-user-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const btnSubmit = document.getElementById('btn-submit');
        btnSubmit.textContent = "Đang xử lý...";
        btnSubmit.disabled = true;

        // Quét mảng các ô checkbox mà Admin đã tích
        const checkedBoxes = document.querySelectorAll('.chk-quyen:checked');
        const mangQuyen = Array.from(checkedBoxes).map(cb => cb.value);

        if (mangQuyen.length === 0) {
            alert("Vui lòng tích chọn ít nhất 1 quyền truy cập cho nhân viên này!");
            btnSubmit.textContent = "Lưu tài khoản";
            btnSubmit.disabled = false;
            return;
        }

        const newUser = {
            ho_ten: document.getElementById('input-hoten').value.trim(),
            ten_dang_nhap: document.getElementById('input-user').value.trim(),
            mat_khau: document.getElementById('input-pass').value.trim(),
            ten_quyen: document.getElementById('input-rolename').value.trim(),
            chi_tiet_quyen: mangQuyen, // Supabase JSONB lưu mảng mượt mà
            trang_thai: true
        };

        const { error } = await supabase.from('tai_khoan').insert([newUser]);

        btnSubmit.textContent = "Lưu tài khoản";
        btnSubmit.disabled = false;

        if (error) {
            alert("Lỗi: Tên đăng nhập này có thể đã tồn tại trong hệ thống. Hãy chọn tên khác!");
            console.error(error);
        } else {
            document.getElementById('add-user-form').reset();
            modal.classList.add('hidden');
            fetchUsers();
        }
    });
});