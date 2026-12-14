import unittest
import requests

from app.database import SessionLocal
from app.models import Flower, Order, StaffHandover, User
from app.services.ai_tools import execute_tool

BASE_URL = "http://127.0.0.1:8000"


class _LiveClient:
    def get(self, path, headers=None):
        return requests.get(f"{BASE_URL}{path}", headers=headers, timeout=15)

    def post(self, path, json=None, headers=None):
        return requests.post(f"{BASE_URL}{path}", json=json, headers=headers, timeout=15)

    def put(self, path, json=None, headers=None):
        return requests.put(f"{BASE_URL}{path}", json=json, headers=headers, timeout=15)

    def delete(self, path, headers=None):
        return requests.delete(f"{BASE_URL}{path}", headers=headers, timeout=15)


class SmartFlowerBackendTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = _LiveClient()
        admin_res = cls.client.post(
            "/api/auth/login",
            json={"email": "admin@smartflower.vn", "password": "admin123", "expected_role": "admin"},
        )
        assert admin_res.status_code == 200, admin_res.text
        cls.admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

        cust_res = cls.client.post(
            "/api/auth/login",
            json={"email": "khach@smartflower.vn", "password": "khach123", "expected_role": "customer"},
        )
        assert cust_res.status_code == 200, cust_res.text
        cls.cust_headers = {"Authorization": f"Bearer {cust_res.json()['access_token']}"}

    def setUp(self):
        pass

    def test_01_tool_search_flowers_in_stock_and_budget(self):
        with SessionLocal() as db:
            res = execute_tool(db, "search_flowers", {"keyword": "hồng", "max_price": 500000})
            self.assertTrue(res["ok"])
            self.assertLessEqual(res["count"], 5)
            self.assertGreater(res["count"], 0)
            for f in res["flowers"]:
                self.assertLessEqual(f["price"], 500000)
                self.assertGreater(f["stock_quantity"], 0)

            res_low = execute_tool(db, "search_flowers", {"max_price": 150000})
            self.assertTrue(res_low["ok"])
            self.assertEqual(res_low["count"], 0)
            self.assertGreaterEqual(res_low["cheapest_shop_price"], 200000)

    def test_02_tool_check_stock_valid_and_404(self):
        with SessionLocal() as db:
            ok_res = execute_tool(db, "check_stock", {"flower_id": 1})
            self.assertTrue(ok_res["ok"])
            self.assertEqual(ok_res["status_code"], 200)
            self.assertGreaterEqual(ok_res["stock_quantity"], 0)

            miss_res = execute_tool(db, "check_stock", {"flower_id": 999999})
            self.assertFalse(miss_res["ok"])
            self.assertEqual(miss_res["status_code"], 404)

    def test_03_tool_track_order_masks_pii_publicly_and_shows_for_owner(self):
        with SessionLocal() as db:
            pub = execute_tool(db, "track_order", {"order_code": "DH-2881"}, current_user=None)
            self.assertTrue(pub["ok"])
            self.assertTrue(pub["pii_masked"])
            self.assertIn("***", pub["customer_name"])
            self.assertIn("****", pub["customer_phone"])

            owner = db.query(User).filter(User.email == "khach@smartflower.vn").first()
            priv = execute_tool(db, "track_order", {"order_code": "DH-2881"}, current_user=owner)
            self.assertTrue(priv["ok"])
            self.assertFalse(priv["pii_masked"])
            self.assertEqual(priv["customer_name"], "Nguyễn Như Quỳnh")

    def test_04_tool_handover_to_staff_and_unknown_tool_blocked(self):
        with SessionLocal() as db:
            res = execute_tool(db, "handover_to_staff", {"conversation_id": "test-conv-1", "reason": "Cần tư vấn gấp"})
            self.assertTrue(res["ok"])
            self.assertTrue(res["ticket_id"].startswith("HT-"))
            # Cleanup test handover row
            db.query(StaffHandover).filter(StaffHandover.conversation_id == "test-conv-1").delete()
            db.commit()

            blocked = execute_tool(db, "drop_database", {})
            self.assertFalse(blocked["ok"])

    def test_05_admin_product_crud_soft_delete_and_validation(self):
        # Customer forbidden (403)
        r_forbid = self.client.post(
            "/api/flowers/",
            headers=self.cust_headers,
            json={"name": "Hoa Test", "price": 300000, "stock_quantity": 5},
        )
        self.assertEqual(r_forbid.status_code, 403)

        # Invalid price <= 0 rejected (400)
        r_bad = self.client.post(
            "/api/flowers/",
            headers=self.admin_headers,
            json={"name": "Hoa Lỗi", "price": 0, "stock_quantity": 5},
        )
        self.assertEqual(r_bad.status_code, 400)

        # Create valid product
        r_create = self.client.post(
            "/api/flowers/",
            headers=self.admin_headers,
            json={"name": "Bó Hoa Kiểm Thử CRUD", "price": 420000, "stock_quantity": 8, "occasion": "Sinh nhật"},
        )
        self.assertEqual(r_create.status_code, 200)
        created = r_create.json()
        fid = created["id"]

        # Update price & stock
        r_upd = self.client.put(
            f"/api/flowers/{fid}",
            headers=self.admin_headers,
            json={"price": 460000, "stock_quantity": 12},
        )
        self.assertEqual(r_upd.status_code, 200)
        self.assertEqual(r_upd.json()["price"], 460000.0)
        self.assertEqual(r_upd.json()["stock_quantity"], 12)

        # Soft delete -> hidden from public storefront (404)
        r_del = self.client.delete(f"/api/flowers/{fid}", headers=self.admin_headers)
        self.assertEqual(r_del.status_code, 200)
        self.assertEqual(self.client.get(f"/api/flowers/{fid}").status_code, 404)

        # Hard cleanup test product so DB stays clean (50 original flowers)
        with SessionLocal() as db:
            db.query(Flower).filter(Flower.id == fid).delete()
            db.commit()

    def test_06_order_secure_code_and_stock_deduct_restore_once(self):
        with SessionLocal() as db:
            f1 = db.query(Flower).filter(Flower.id == 1).first()
            orig_stock = f1.stock_quantity

        r_order = self.client.post(
            "/api/orders/",
            json={
                "customer_name": "Khách Kiểm Thử",
                "customer_phone": "0909123456",
                "delivery_address": "TP. Thái Nguyên",
                "card_message": "Chúc mừng",
                "total_amount": 900000,
                "items": [{"flower_id": 1, "flower_name": "Bó hoa Sinh Nhật Ngọt Ngào", "price": 450000, "quantity": 2}],
            },
        )
        self.assertEqual(r_order.status_code, 200)
        code = r_order.json()["order_code"]
        self.assertRegex(code, r"^DH-[A-Z0-9]{8}$")

        # Find order id
        all_orders = self.client.get("/api/orders/", headers=self.admin_headers).json()
        oid = next(o["id"] for o in all_orders if o["order_code"] == code)

        # Confirm twice -> stock deducted strictly ONCE
        self.client.put(f"/api/orders/{oid}/status", headers=self.admin_headers, json={"status": "Đã xác nhận"})
        self.client.put(f"/api/orders/{oid}/status", headers=self.admin_headers, json={"status": "Đang giao hoa"})
        with SessionLocal() as db:
            after_deduct = db.query(Flower).filter(Flower.id == 1).first().stock_quantity
        self.assertEqual(after_deduct, orig_stock - 2)

        # Cancel twice -> stock restored strictly ONCE
        self.client.put(f"/api/orders/{oid}/status", headers=self.admin_headers, json={"status": "Đã hủy"})
        self.client.put(f"/api/orders/{oid}/status", headers=self.admin_headers, json={"status": "Đã hủy"})
        with SessionLocal() as db:
            after_restore = db.query(Flower).filter(Flower.id == 1).first().stock_quantity
            # Cleanup test order
            order_obj = db.query(Order).filter(Order.id == oid).first()
            if order_obj:
                for it in list(order_obj.items):
                    db.delete(it)
                db.delete(order_obj)
            db.commit()
        self.assertEqual(after_restore, orig_stock)

    def test_07_admin_stats_and_image_mime_security(self):
        r_stats = self.client.get("/api/orders/stats?days=14", headers=self.admin_headers)
        self.assertEqual(r_stats.status_code, 200)
        body = r_stats.json()
        self.assertEqual(len(body["daily_revenue"]), 14)
        self.assertIn("top_flowers", body)
        self.assertIn("status_breakdown", body)

        # Bad MIME rejected (400)
        r_bad_mime = self.client.post(
            "/api/chat/",
            json={"message": "soi hoa", "image_base64": "data:application/pdf;base64,JVBERi0xLjQ="},
        )
        self.assertEqual(r_bad_mime.status_code, 400)


if __name__ == "__main__":
    unittest.main()
