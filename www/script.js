// Nhúng thư viện Supabase (Có thể dùng Web hoặc App)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// THAY ĐƯỜNG DẪN VÀ KEY SUPABASE CỦA BẠN VÀO ĐÂY SAU
const supabaseUrl = 'https://jxwcvcgymjhnynfgughe.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4d2N2Y2d5bWpobnluZmd1Z2hlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ0MTM0NDQsImV4cCI6MjA5OTk4OTQ0NH0.W9A1oLpZnDW8ER_q47zOAaX6srY-_9kwI3-t3U_oV7o' 

const supabase = createClient(supabaseUrl, supabaseKey);

// DOM Elements
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const togglePasswordBtn = document.getElementById('toggle-password');
const eyeIcon = document.getElementById('eye-icon');
const btnLogin = document.getElementById('btn-login');
const btnText = document.getElementById('btn-text');
const errorMsg = document.getElementById('error-msg');

// 1. TÍNH NĂNG ẨN/HIỆN MẬT KHẨU
togglePasswordBtn.addEventListener('click', () => {
    // Đổi type của input
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    // Đổi icon con mắt (Mở / Gạch chéo)
    if (type === 'text') {
        eyeIcon.innerHTML = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;
    } else {
        eyeIcon.innerHTML = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>`;
    }
});

// 2. TÍNH NĂNG ĐĂNG NHẬP (Bảo mật form)
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // Tránh load lại trang
    
    // Trim khoảng trắng thừa để tránh lỗi gõ nhầm
    const user = usernameInput.value.trim();
    const pass = passwordInput.value.trim();
    
    // Trạng thái Loading (Chống spam nút)
    errorMsg.classList.add('hidden');
    btnLogin.disabled = true;
    btnText.textContent = 'ĐANG XỬ LÝ...';

    // KIỂM TRA NHANH: Tài khoản test (Nhớ xóa đi khi dùng data thật)
    if (user === 'admin' && pass === 'admin123') {
        // Mô phỏng độ trễ mạng để test UI
        setTimeout(() => {
            window.location.href = 'wms-project/home/index.html';
        }, 800);
        return;
    }

    // Giao tiếp với Supabase
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', user)
            .eq('password', pass) // Lưu ý: Thực tế không nên lưu pass thô, nên mã hóa
            .single();

        if (error || !data) {
            throw new Error("Tài khoản hoặc mật khẩu không chính xác!");
        }

        // Đăng nhập thành công
        window.location.href = 'wms-project/home/index.html';

    } catch (error) {
        // Báo lỗi
        errorMsg.textContent = error.message;
        errorMsg.classList.remove('hidden');
        
        // Trả lại trạng thái nút
        btnLogin.disabled = false;
        btnText.textContent = 'ĐĂNG NHẬP';
    }
});