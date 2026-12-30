# TaskFlow — Kanban & Personal Task Planner (GitHub Edition)

แอปพลิเคชันจัดการงาน จัดลำดับความสำคัญ และวางแผนการทำงานส่วนบุคคล (Single-User) แบบ **Local-First PWA** พัฒนาด้วย **Vue 3 + Pinia + Tailwind CSS** โฮสต์ฟรีผ่าน **GitHub Pages** และซิงก์ข้อมูลข้ามคอมพิวเตอร์/มือถือผ่าน **Private GitHub Repository**

## จุดเด่น
- **Desktop-First Kanban Board:** ลากการ์ดข้ามคอลัมน์ (`Inbox`, `Todo`, `In Progress`, `Done`, `Blocked`) และจัดลำดับบน-ล่างแบบ Fractional Indexing
- **Mobile Companion UI:** สลับเป็นแท็บคอลัมน์ด้านบนอัตโนมัติบนหน้าจอมือถือ เปลี่ยนสถานะงานได้ในแตะเดียวโดยไม่ต้องลากข้ามจอเล็ก
- **Today Focus & Workload Budget:** แยก *วันลงมือทำ (`scheduledDate`)* ออกจาก *กำหนดส่งจริง (`dueDate`)* พร้อมคำนวณเวลารวมของงานวันนี้เทียบกับงบเวลาโฟกัส 6 ชม./วัน
- **Quick Capture Syntax:** กดปุ่ม `N` แล้วพิมพ์สูตรลัด เช่น `สรุปแผนไตรมาส !p1 @พรุ่งนี้ ~45m #งานด่วน`
- **100% GitHub Ecosystem & Offline-Ready:** ข้อมูลบันทึกในเครื่อง (`IndexedDB`) ทันที 0ms และ Sync เป็นไฟล์ `data/workspace.json` ลง Private GitHub Repo พร้อมระบบ Entity-Level Conflict Merge

---

## การรันในเครื่อง (Local Development)

```bash
npm install
npm run dev
```

---

## ขั้นตอนการ Deploy ขึ้น GitHub Pages และการผูกฐานข้อมูลส่วนตัว

### ส่วนที่ 1: นำเว็บขึ้น GitHub Pages
1. สร้าง Repository สำหรับเก็บโค้ดแอปนี้บน GitHub แล้ว Push โค้ดขึ้น branch `main`
2. ไปที่หน้า Repository บน GitHub &rarr; **Settings &rarr; Pages**
3. ในหัวข้อ **Build and deployment (Source)** เลือกเป็น **GitHub Actions**
4. GitHub Actions (`.github/workflows/deploy.yml`) จะ Build และเผยแพร่เว็บให้โดยอัตโนมัติที่ `https://<username>.github.io/<repo-name>/`

### ส่วนที่ 2: สร้าง Private Repo สำหรับเก็บข้อมูลงาน (ทำครั้งเดียว)
1. สร้าง Repository ใหม่อีก 1 อันบน GitHub ตั้งเป็น **Private** (เช่น `my-tasks-data`) และติ๊ก *Add a README file*
2. ไปที่โปรไฟล์ GitHub ของคุณ &rarr; **Settings &rarr; Developer settings &rarr; Personal access tokens &rarr; Fine-grained tokens**
3. กด **Generate new token**:
   - **Repository access:** เลือก *Only select repositories* &rarr; เลือกเฉพาะ `my-tasks-data`
   - **Permissions &rarr; Repository permissions:** เปิดสิทธิ์ **Contents: Read and write** เพียงข้อเดียว
4. เปิดเว็บแอป TaskFlow (ทั้งบนคอมและมือถือ) &rarr; คลิก **ตั้งค่า GitHub Sync** &rarr; กรอกชื่อ Owner, ชื่อ Private Repo และ Token ที่สร้างไว้
