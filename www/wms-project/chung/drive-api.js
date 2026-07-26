// THAY BẰNG WEB APP URL BẠN VỪA COPY Ở BƯỚC 1
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw7l7mtmbqkLCx-Xe0ZFOx1spQPKJ0gbdG2P-vF79_7zxu2QogtpK3IsWkaD3lH6s9X/exec';

// Hàm lấy danh sách ảnh từ Drive
export async function fetchDriveImages() {
    try {
        const response = await fetch(APPS_SCRIPT_URL);
        const imageMap = await response.json();
        console.log("Đã tải Map Hình ảnh từ Drive:", imageMap);
        return imageMap;
    } catch (error) {
        console.error("Lỗi khi tải ảnh từ Drive:", error);
        return {}; // Trả về object rỗng nếu lỗi để web không bị sập
    }
}