from fastapi.testclient import TestClient
from app.main import app, parse_receipt_text

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_barcode_local_hit():
    res = client.get("/barcode/8901262010016")
    assert res.status_code == 200
    data = res.json()
    assert data["found"] is True
    assert data["product"]["name"] == "Whole Milk"


def test_barcode_fallback():
    res = client.get("/barcode/9999999999999")
    assert res.status_code == 200
    assert res.json()["found"] is False


def test_parse_receipt_text():
    raw = "Whole Milk 2 L Rs 136\nTomatoes 1 KG 45"
    items = parse_receipt_text(raw)
    assert len(items) == 2
    assert items[0]["name"] == "Whole Milk"
    assert items[0]["price"] == 136.0
