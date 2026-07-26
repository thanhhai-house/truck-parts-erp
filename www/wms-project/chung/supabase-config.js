// Dùng module import trực tiếp từ CDN của Supabase (Chạy mượt trên Live Server)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

// THAY 2 DÒNG NÀY BẰNG URL VÀ KEY TRONG PROJECT SUPABASE CỦA BẠN
const supabaseUrl = 'https://jxwcvcgymjhnynfgughe.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4d2N2Y2d5bWpobnluZmd1Z2hlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ0MTM0NDQsImV4cCI6MjA5OTk4OTQ0NH0.W9A1oLpZnDW8ER_q47zOAaX6srY-_9kwI3-t3U_oV7o' 

export const supabase = createClient(supabaseUrl, supabaseKey)

console.log("Đã kết nối Supabase thành công!");