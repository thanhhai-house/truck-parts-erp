import { supabase } from '../chung/supabase-config.js';

let currentDate = new Date();
let tasksData = [];
let selectedDateString = "";
let chartImportInstance = null;
let chartExportInstance = null;

// 1. KÉO DỮ LIỆU SẢN PHẨM & CẢNH BÁO
async function fetchProductStats() {
    const { data, error } = await supabase.from('san_pham_loc').select('*');
    if (error) return console.error("Lỗi lấy dữ liệu sản phẩm:", error);

    const products = data || [];
    let totalImport = 0, totalExport = 0;
    let alertProducts = [];

    products.forEach(p => {
        totalImport += (p.nhap_kho || 0);
        totalExport += (p.xuat_kho || 0);
        if (p.ton_cuoi_ky <= p.gioi_han_ton) alertProducts.push(p);
    });

    document.getElementById('sum-total-products').textContent = products.length;
    document.getElementById('sum-total-imports').textContent = totalImport;
    document.getElementById('sum-total-exports').textContent = totalExport;
    document.getElementById('sum-total-alerts').textContent = alertProducts.length;

    const alertTbody = document.getElementById('alert-table-body');
    if (alertProducts.length === 0) {
        alertTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px; color:#166534; background:#dcfce7;">✅ Kho an toàn!</td></tr>`;
    } else {
        alertTbody.innerHTML = alertProducts.map(p => `
            <tr>
                <td style="font-weight: 500;">${p.oem}</td>
                <td>${p.ten_sp}</td>
                <td style="color: #ef4444; font-weight: bold;">${p.ton_cuoi_ky}</td>
                <td><span class="badge warning">Sắp hết</span></td>
            </tr>`).join('');
    }
}

// 2. KÉO DỮ LIỆU NHIỆM VỤ CHO LỊCH
async function fetchTasks() {
    const { data, error } = await supabase.from('nhiem_vu').select('*');
    if (error) return console.error("Lỗi lấy nhiệm vụ:", error);
    
    tasksData = data || [];
    document.getElementById('total-tasks').textContent = tasksData.filter(t => t.trang_thai === false).length;

    renderCalendar();
    const today = new Date();
    selectedDateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    renderTaskList(today); 
}

function renderCalendar() {
    const monthYearText = document.getElementById("month-year");
    const daysContainer = document.getElementById("calendar-days");
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYearText.textContent = `Tháng ${month + 1} / ${year}`;
    const firstDay = new Date(year, month, 1).getDay(); 
    const daysInMonth = new Date(year, month + 1, 0).getDate(); 
    const today = new Date(); 

    let daysHTML = "";
    for (let i = 0; i < firstDay; i++) { daysHTML += `<div class="calendar-day empty"></div>`; }

    for (let i = 1; i <= daysInMonth; i++) {
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        let statusClass = "";
        const isToday = i === today.getDate() && month === today.getMonth() && year === today.getFullYear();
        const tasksForDay = tasksData.filter(t => t.han_nhiem_vu === dateString && t.trang_thai === false);

        if (isToday) statusClass = "today";
        else if (tasksForDay.length > 0) {
            const taskDate = new Date(dateString);
            const compareToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
            statusClass = taskDate < compareToday ? "overdue" : "upcoming";
        }
        const selectedClass = (dateString === selectedDateString) ? "selected" : "";
        daysHTML += `<div class="calendar-day ${statusClass} ${selectedClass}" data-date="${dateString}">${i}</div>`;
    }
    daysContainer.innerHTML = daysHTML;

    document.querySelectorAll('.calendar-day:not(.empty)').forEach(day => {
        day.addEventListener('click', (e) => {
            selectedDateString = e.target.getAttribute('data-date'); 
            renderCalendar(); 
            renderTaskList(new Date(selectedDateString)); 
        });
    });
}

function renderTaskList(dateObj) {
    const dateString = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    document.getElementById('task-date-title').textContent = `Nhiệm vụ ngày ${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()}`;
    const tasksForDay = tasksData.filter(t => t.han_nhiem_vu === dateString);
    document.getElementById('task-count-subtitle').textContent = `Có ${tasksForDay.length} nhiệm vụ`;

    const tbody = document.getElementById('task-table-body');
    if (tasksForDay.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 30px; color:#9ca3af;">Không có nhiệm vụ nào</td></tr>`;
        return;
    }

    tbody.innerHTML = tasksForDay.map(task => {
        let prioBadge = `<span class="badge warning">${task.muc_uu_tien || 'Bình thường'}</span>`;
        if(task.muc_uu_tien === 'Cao') prioBadge = `<span class="badge danger">Cao</span>`;
        if(task.muc_uu_tien === 'Thấp') prioBadge = `<span style="font-size:12px; color: gray;">Thấp</span>`;

        const statusBadge = task.trang_thai ? `<span class="badge success">Đã xong</span>` : `<span class="badge warning">Đang làm</span>`;
        const createdDate = task.ngay_nhap ? new Date(task.ngay_nhap).toLocaleDateString('vi-VN') : 'N/A';
        return `<tr><td style="font-weight: 500;">${task.ten_nhiem_vu}</td><td style="color: gray;">${createdDate}</td><td>${prioBadge}</td><td>${statusBadge}</td></tr>`;
    }).join('');
}

// 3. KÉO DỮ LIỆU THỰC TẾ CHO BIỂU ĐỒ (MỚI)
async function fetchChartData() {
    const currentYear = new Date().getFullYear();
    let importData = Array(12).fill(0);
    let exportData = Array(12).fill(0);

    // Kéo dữ liệu Bảng Nhập kho
    const { data: dataNhap } = await supabase.from('nhap_kho').select('ngay_nhap, so_luong');
    if (dataNhap) {
        dataNhap.forEach(item => {
            const date = new Date(item.ngay_nhap);
            if (date.getFullYear() === currentYear) importData[date.getMonth()] += item.so_luong;
        });
    }

    // Kéo dữ liệu Bảng Xuất kho
    const { data: dataXuat } = await supabase.from('xuat_kho').select('ngay_xuat, so_luong');
    if (dataXuat) {
        dataXuat.forEach(item => {
            const date = new Date(item.ngay_xuat);
            if (date.getFullYear() === currentYear) exportData[date.getMonth()] += item.so_luong;
        });
    }

    renderCharts(importData, exportData);
}

function renderCharts(importData, exportData) {
    const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, border: {display: false} } } };
    
    if(chartImportInstance) chartImportInstance.destroy();
    chartImportInstance = new Chart(document.getElementById('importChart').getContext('2d'), {
        type: 'line',
        data: { labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], datasets: [{ data: importData, borderColor: '#22c55e', backgroundColor: 'rgba(34, 197, 94, 0.1)', borderWidth: 2, fill: true, tension: 0.4 }] }, options: chartOptions
    });
    
    if(chartExportInstance) chartExportInstance.destroy();
    chartExportInstance = new Chart(document.getElementById('exportChart').getContext('2d'), {
        type: 'bar',
        data: { labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], datasets: [{ data: exportData, backgroundColor: '#3b82f6', borderRadius: 4 }] }, options: chartOptions
    });
}

// 4. KHỞI CHẠY KHI MỞ TRANG
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("prev-month").addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    document.getElementById("next-month").addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    fetchTasks();
    fetchProductStats(); 
    fetchChartData(); // Gọi hàm vẽ biểu đồ thực tế
});