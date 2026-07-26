// Nhúng thư viện Supabase (Dùng CDN để chạy trực tiếp trên Web/App)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// THAY ĐƯỜNG DẪN VÀ KEY SUPABASE CỦA BẠN VÀO ĐÂY
const supabaseUrl = 'https://jxwcvcgymjhnynfgughe.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4d2N2Y2d5bWpobnluZmd1Z2hlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ0MTM0NDQsImV4cCI6MjA5OTk4OTQ0NH0.W9A1oLpZnDW8ER_q47zOAaX6srY-_9kwI3-t3U_oV7o' 
const supabase = createClient(supabaseUrl, supabaseKey);

const loginForm = document.getElementById('login-form');
const errorMsg = document.getElementById('error-msg');
const btnLogin = document.getElementById('btn-login');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // CHẶN LỖI LOAD LẠI TRANG KHI BẤM NÚT
    
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value.trim();
    
    // Đổi chữ nút thành Đang xử lý...
    btnLogin.innerHTML = '<span>ĐANG XỬ LÝ...</span>';
    errorMsg.classList.add('hidden');

    // TÀI KHOẢN TEST: Dành cho bạn test trước (Gõ đúng admin/admin123 là vào)
    if (user === 'admin' && pass === 'admin123') {
        alert("Đăng nhập thành công với tài khoản Test!");
        // Chuyển hướng sang trang chính (bạn cần tạo file dashboard.html)
        window.location.href = 'dashboard.html'; 
        return;
    }

    try {
        // Kết nối cơ sở dữ liệu thật (Bảng 'users' cần có cột 'username' và 'password')
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', user)
            .eq('password', pass)
            .single();

        if (data) {
            alert("Đăng nhập CSDL thành công!");
            window.location.href = 'dashboard.html'; // Chuyển trang
        } else {
            throw new Error("Sai tài khoản");
        }
    } catch (error) {
        errorMsg.textContent = "Tài khoản hoặc mật khẩu không chính xác!";
        errorMsg.classList.remove('hidden');
        btnLogin.innerHTML = '<span>ĐĂNG NHẬP</span> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
    }
});