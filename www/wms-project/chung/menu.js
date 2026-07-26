// ==========================================
// 1. TỰ ĐỘNG TÌM ĐƯỜNG DẪN GỐC (PREFIX)
// ==========================================
// Kỹ thuật này giúp menu tự biết nó đang được gọi từ thư mục sâu bao nhiêu tầng để điền dấu "../" cho chuẩn
const scriptTag = document.querySelector('script[src*="menu.js"]');
const prefix = scriptTag ? scriptTag.getAttribute('src').replace('chung/menu.js', '') : '../';

// ==========================================
// 2. KIỂM TRA ĐĂNG NHẬP & BẢO MẬT
// ==========================================
const userData = JSON.parse(localStorage.getItem('wms_user'));
const currentPath = window.location.pathname;

// Nếu chưa có dữ liệu user (chưa đăng nhập) và không phải đang ở trang đăng nhập -> Đuổi về trang login
if (!userData && !currentPath.includes('/dang-nhap/')) {
    window.location.href = prefix + 'dang-nhap/index.html';
}

// Nếu đang ở trang Login thì KHÔNG render menu
if (!currentPath.includes('/dang-nhap/')) {
    
    // ==========================================
    // 3. TẠO HTML CHO THANH MENU BÊN TRÁI
    // ==========================================
    const sidebarHTML = `
        <aside class="sidebar">
            <div class="sidebar-logo">
                <h2>WMS AUTO</h2>
            </div>
            
            <nav class="sidebar-nav">
                <a href="${prefix}home/index.html" class="nav-item">🏠 Dashboard</a>
                <a href="${prefix}nhiem-vu/index.html" class="nav-item">📋 Nhiệm vụ</a>
                <a href="${prefix}san-pham/index.html" class="nav-item">📦 Sản phẩm</a>
                
                <a href="${prefix}tra-oem/index.html" class="nav-item nav-oem">🌐 Tra mã OEM Quốc tế</a>
                
                <a href="${prefix}ai-nhap-lieu/index.html" class="nav-item nav-ai">✨ AI Nhập Liệu PDF</a>
                <a href="${prefix}ghi-chu/index.html" class="nav-item nav-note">📝 Ghi chú & Bảng tin</a>
                
                <!-- DROPDOWN QUẢN LÝ KHO -->
                <div class="dropdown">
                    <div class="nav-item dropdown-btn">🏢 Quản lý Kho <span style="font-size: 10px; margin-left: auto;">▼</span></div>
                    <div class="dropdown-content">
                        <a href="${prefix}quan-ly-kho/kiem-kho/index.html" class="nav-item">📦 Kiểm kho (Tồn)</a>
                        <a href="${prefix}quan-ly-kho/nhap-kho/index.html" class="nav-item">📥 Nhập kho</a>
                        <a href="${prefix}quan-ly-kho/xuat-kho/index.html" class="nav-item">📤 Xuất kho</a>
                    </div>
                </div>
                
                <!-- MENU ADMIN: MẶC ĐỊNH ẨN, CHỈ HIỆN KHI CÓ QUYỀN -->
                <a href="${prefix}quan-ly-nhan-su/index.html" class="nav-item nav-admin" id="menu-admin" style="display: none;">👥 Quản lý Nhân sự</a>
            </nav>

            <!-- KHU VỰC HIỂN THỊ TÊN NGƯỜI DÙNG & NÚT ĐĂNG XUẤT -->
            <div class="user-info-box">
                <p>Xin chào,<br><strong>${userData ? userData.ho_ten : 'Khách'}</strong></p>
                <button class="btn-logout" onclick="logoutWMS()">Đăng Xuất</button>
            </div>
        </aside>
    `;

    // Chèn HTML vào thẻ <div id="sidebar-container"> trên các trang
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
        sidebarContainer.innerHTML = sidebarHTML;
    }

    // ==========================================
    // 4. LOGIC XỬ LÝ GIAO DIỆN SAU KHI TẠO HTML
    // ==========================================
    document.addEventListener("DOMContentLoaded", () => {
        
        // A. KIỂM TRA PHÂN QUYỀN ADMIN (Mở khóa menu Quản lý nhân sự)
        if (userData && userData.chi_tiet_quyen && userData.chi_tiet_quyen.includes('admin')) {
            const menuAdmin = document.getElementById('menu-admin');
            if (menuAdmin) {
                menuAdmin.style.display = 'flex';
            }
        }

        // B. TỰ ĐỘNG BÔI ĐẬM (HIGHLIGHT) TRANG ĐANG CHỌN
        const navItems = document.querySelectorAll('.sidebar-nav a.nav-item');
        navItems.forEach(item => {
            const href = item.getAttribute('href');
            if (!href) return;

            // Cắt sạch ký tự ../ để so sánh tên thư mục cho chuẩn xác
            const cleanHref = href.replace(/\.\.\//g, '');
            
            // Nếu đường dẫn hiện tại chứa link của menu này thì highlight nó lên
            if (currentPath.includes(cleanHref) && cleanHref !== '') {
                item.classList.add('active');
                
                // Kỹ thuật Ép mở Dropdown nếu menu con của Quản lý Kho đang được chọn
                const parentDropdown = item.closest('.dropdown-content');
                if (parentDropdown) {
                    parentDropdown.style.display = 'flex';
                    // Đổi màu nút Cha (Quản lý kho) thành màu trắng cho dễ nhìn
                    if(parentDropdown.previousElementSibling) {
                        parentDropdown.previousElementSibling.style.color = '#fff';
                    }
                }
            }
        });
    });
}

// ==========================================
// 5. HÀM ĐĂNG XUẤT HỆ THỐNG
// ==========================================
// Gắn vào window để gọi từ thuộc tính onclick="logoutWMS()" trong HTML
window.logoutWMS = function() {
    if(confirm("Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?")) {
        localStorage.removeItem('wms_user');
        window.location.href = prefix + 'dang-nhap/index.html';
    }
}