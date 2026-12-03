1. **หน้าที่ของแต่ละตาราง**

    1.1 users
        ทำหน้าที่เก็บข้อมูลของ พนักงาน หัวหน้า และ ฝ่ายการเงิน และเก็บข้อมูลหัวหน้าของพนักงานแต่ละคน

    1.2 expense_claims
        สร้างใบเบิกเป็น darft จะสร้างข้อมูลในตารางนี้ เก็บข้อมูล status total_amount และ เวลา กดส่ง

    1.3 expense_items
        รายการของใบเบิกสามารถมีได้หลายรายการ เก็บข้อมูลพวก จำนวนเงิน วันที่ และคำอธิบาย และดึงหมวดหมู่จาก categories

    1.4 categories
        ในระบบนี้เป็นตารางเก็บ ประเภทของค่าใช้จ่าย ที่ให้เลือกตอนเพิ่มรายการในใบเบิก

    1.5 expense_actions
        ทำหน้าที่เก็บประวัติของใบเบิกว่ามีคนทำอะไรกับใบเบิกช่วงไหนและเปลี่ยน status เป็นอะไร และเหตุผลทำไมให้แก้หรือปฏิเสธ รายการนั้นไป

2. **Constraint และเหตุผล** 

    2.1 users

        2.1.1 unique email 
            กันผู้ใช้ซ้ำกับกันคนที่ใช้อีเมลเดียวกันที่ระบุตัวตนไม่ได้

        2.1.2 foreign key manager_id  
            เอาไว้ระบุว่าหัวหน้าของลูกทีมคนนี้คือไครและกันหัวหน้าที่ไม่มีอยู่จริงและ
            ON DELETE RESTRICT
            กันลบหัวหน้าไม่งั้นลูกทีมจะไม่มีหัวหน้า

        2.1.3 CHECK key manager_id
            เป็นหัวหน้าตัวเองไม่ได้ กันการอนุมัติใบเบิกของตัวเอง และถ้าเป็น employee ต้องมีหัวหน้า 

        2.1.4 CHECK role
            เช็กว่าค่าที่ส่งมาใช่ employee | manager | finance หรือไม่กันการสะกดผิด

    2.2 expense_claims

        2.2.1 foreign key owner_id
            กันใบเบิกที่ไม่มีเจ้าของ
            ON DELETE RESTRICT
            ห้ามลบผู้ใช้ที่มีใบเบิก เพื่อเก็บหลักฐานการเบิกเงิน

        2.2.2 CHECK status 
            กันสถานะสะกดผิด สถานะต้องเป็น 1 ใน 6 
            status	            ความหมาย
            draft	            ร่าง ยังไม่ส่ง
            pending_manager	    รอหัวหน้า
            pending_finance	    รอ finance (เฉพาะยอด > 5,000)
            approved	        อนุมัติแล้ว (จบ)
            rejected	        ถูกปฏิเสธ (จบ)
            returned	        ส่งกลับให้แก้

        2.2.3 CHECK total_amount 
            กันยอดรวมติดลบ

    2.3 expense_items

        2.3.1 foreign key claim_id 
            กันรายการที่ไม่มีใบเบิก
            ON DELETE CASCADE
            ลบใบแล้วรายการถูกลบตาม เพราะรายการไม่มีความหมายถ้าไม่มีใบ

        2.3.2 foreign key category_id 
            กันการใส่หมวดหมู่ที่ไม่มีอยู่จริง
            ON DELETE RESTRICT
            ห้ามลบหมวดที่มีรายการใช้อยู่
        
        2.3.3 CHECK amount 
            กันการใส่รายการติดลบเพื่อหักยอดให้ต่ำกว่า 5,000 แล้วเลี่ยงขั้น finance

    2.4 categories

        2.4.1 unique name
            กันหมวดชื่อซ้ำกัน

    2.5 expense_actions

        2.5.1 foreign key claim_id
            กันประวัติของใบที่ไม่มีอยู่
            ON DELETE CASCADE
            ลบใบ (ได้เฉพาะ draft/returned) แล้วประวัติถูกลบตาม

        2.5.2 foreign key actor_id
            กันประวัติที่ไม่รู้ว่าใครทำ
            ON DELETE RESTRICT
            ห้ามลบผู้ใช้ที่เคยดำเนินการ เพราะประวัติต้องบอกได้ว่าใครทำ

        2.5.3 CHECK action 
            action ต้องเป็น submit | approve | reject | return เท่านั้น
            กันประวัติที่มี action แปลกๆ ซึ่งอ่านไม่ออกว่าเกิดอะไรขึ้น
        
        2.5.4 CHECK from_status
            กันประวัติบันทึกสถานะที่ไม่มีจริง

        2.5.4 CHECK to_status
            กันประวัติบันทึกสถานะที่ไม่มีจริง
        
        2.5.5 CHECK reason
            ถ้า action เป็น reject หรือ return ต้องมีเหตุผล และห้ามเป็นค่าว่างหรือมีแต่ช่องว่าง
            กันการปฏิเสธหรือส่งกลับโดยไม่บอกเหตุผล ซึ่งทำให้พนักงานไม่รู้ว่าต้องแก้อะไร
            ส่วน submit และ approve ไม่ต้องมีเหตุผล เป็น NULL ได้

3. Index และเหตุผล

    3.1 users

        3.1.1 idx_users_email (unique) คอลัมน์ email
            ไม่มี endpoint ใช้ค้นหา เพราะระบุตัวตนด้วย X-User-ID (id)
            มีไว้กันอีเมลซ้ำ (unique ในข้อ 2.1.1) และใช้ตอน seed ไม่ให้เพิ่มผู้ใช้ซ้ำ

        3.1.2 index manager_id
            endpoint: GET /expense-claims (ผู้เรียกเป็น manager)
            query: WHERE manager_id = ?
            ใช้หาว่าหัวหน้าคนนี้มีลูกทีมเป็นใครบ้าง ก่อนดึงใบเบิกของลูกทีม

    3.2 categories

        3.2.1 idx_categories_name (unique) คอลัมน์ name
            ไม่มี endpoint ใช้ค้นหา
            มีไว้กันชื่อหมวดซ้ำ (unique ในข้อ 2.4.1) และใช้ตอน seed

    3.3 expense_claims

        3.3.1 index (owner_id, status)
            endpoint: GET /expense-claims?status=... (ผู้เรียกเป็น employee หรือ manager)
            query: WHERE owner_id = ? AND status = ?
            employee ใช้หาใบของตัวเองตามสถานะ manager ใช้หาใบของลูกทีมตามสถานะ
            ใส่ owner_id ไว้ก่อน เพราะทุก query ของสองกลุ่มนี้กรองด้วย owner_id เสมอ

        3.3.2 index status
            endpoint: GET /expense-claims?status=... (ผู้เรียกเป็น finance)
            query: WHERE status = ?
            finance เห็นทุกใบ จึงกรองแค่สถานะ ไม่ได้กรอง owner_id
            ใช้ index 3.3.1 ไม่ได้ เพราะ status ไม่ได้เป็นคอลัมน์แรกของ index นั้น

    3.4 expense_items

        3.4.1 index claim_id
            endpoint: GET /expense-claims/:id               ดึงรายการของใบ
                      POST/PATCH/DELETE /expense-claims/:id/items   คำนวณยอดรวมใหม่ (SUM)
                      POST /expense-claims/:id/submit        นับว่ามีรายการอย่างน้อย 1
            query: WHERE claim_id = ?
            Postgres ไม่สร้าง index ให้ FK อัตโนมัติ จึงต้องสร้างเอง

        3.4.2 index category_id
            ไม่มี endpoint ใช้ ช่วยแค่ตอนลบหมวด (ตรวจ ON DELETE RESTRICT)
            แต่ระบบไม่มี endpoint ลบหมวด

    3.5 expense_actions

        3.5.1 index (claim_id, created_at)
            endpoint: GET /expense-claims/:id/actions
            query: WHERE claim_id = ? ORDER BY created_at
            หาประวัติของใบนั้นและเรียงตามเวลาได้ในตัว ไม่ต้อง sort เพิ่ม

        3.5.2 index actor_id
            ไม่มี endpoint ใช้ ช่วยแค่ตอนลบผู้ใช้ (ตรวจ ON DELETE RESTRICT)
            แต่ระบบไม่มี endpoint ลบผู้ใช้

