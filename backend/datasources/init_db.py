import sqlite_utils
import datetime
import random
import os

def init_mock_db():
    # Use path relative to this file
    base_dir = os.path.dirname(os.path.abspath(__file__))
    db_path = os.path.join(base_dir, "external_data.db")

    db = sqlite_utils.Database(db_path)

    # 1. T_WAYBILL_DETAIL_H (Waybill History)
    if "T_WAYBILL_DETAIL_H" not in db.table_names():
        waybills = []
        for i in range(100):
            waybills.append({
                "waybill_no": f"WB{10000+i}",
                "order_date": (datetime.date.today() - datetime.timedelta(days=random.randint(0, 30))).isoformat(),
                "origin_site": random.choice(["Hangzhou", "Shanghai", "Beijing"]),
                "dest_site": random.choice(["Guangzhou", "Shenzhen", "Chengdu"]),
                "weight_kg": random.uniform(10.0, 500.0),
                "status": random.choice(["Delivered", "In Transit", "Delayed", "Exception"]),
                "delay_hours": random.choice([0, 0, 0, 2, 5, 12, 24]) if random.random() < 0.2 else 0
            })
        db["T_WAYBILL_DETAIL_H"].insert_all(waybills, pk="waybill_no")

    # 2. T_TMS_DISPATCH_ORDER (Dispatch Info)
    if "T_TMS_DISPATCH_ORDER" not in db.table_names():
        orders = []
        for i in range(50):
            orders.append({
                "dispatch_id": f"DSP{5000+i}",
                "vehicle_id": f"V{random.randint(100, 999)}",
                "route_name": random.choice(["Line A", "Line B", "Line C"]),
                "loading_rate": random.uniform(0.5, 1.0),
                "departure_time": datetime.datetime.now().isoformat()
            })
        db["T_TMS_DISPATCH_ORDER"].insert_all(orders, pk="dispatch_id")

    print(f"Mock DB Initialized at {db_path}")

if __name__ == "__main__":
    init_mock_db()
