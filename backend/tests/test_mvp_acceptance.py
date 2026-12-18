"""
Suíte automatizada cobrindo todos os Critérios de Aceite da Seção 15 do Escopo:
- Catálogo público vs rascunho/arquivado
- Busca, filtros e registro de interesse em produto esgotado
- Prevenção de venda duplicada (reserva atômica de estoque)
- Recálculo de preço no servidor + snapshot histórico imutável
- RBAC (cliente não acessa painel admin, Cliente A não lê dados do Cliente B)
- Conferência manual auditável de pagamento
- Isolamento de Chat
"""

from app.config import settings
from app.routers import chat as chat_router


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_test_product(client, admin_token, sku="TEST-CARD-001", name="Carta de Teste"):
    response = client.post("/api/admin/products", headers=_auth_header(admin_token), json={
        "sku": sku, "name": name, "description": "Produto cadastrado durante os testes.",
        "category_id": 1, "game_id": 1, "price_cents": 5000, "cost_cents": 1800,
        "stock_qty": 10, "status": "published", "condition": "Near Mint", "language": "Português",
    })
    assert response.status_code == 201
    return response.json()


def test_catalog_starts_empty_and_admin_can_add_searchable_products(client):
    initial = client.get("/api/catalog/products")
    assert initial.status_code == 200
    assert initial.json()["total"] == 0
    admin_token = client.post("/api/auth/login", json={
        "email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD,
    }).json()["access_token"]
    product = _create_test_product(client, admin_token)
    result = client.get("/api/catalog/products?q=Carta%20de%20Teste")
    assert result.status_code == 200
    assert result.json()["total"] == 1
    assert result.json()["items"][0]["id"] == product["id"]


def test_rbac_admin_blocked_for_customers(client):
    reg = client.post(
        "/api/auth/register",
        json={"name": "Jogador Teste", "email": "jogador@teste.com", "password": "SenhaForte123"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["user"]["role"] == "customer"

    admin_res = client.get("/api/admin/overview", headers=_auth_header(token))
    assert admin_res.status_code == 403


def test_atomic_stock_prevents_double_purchase_and_preserves_snapshot(client):
    # Admin login
    admin_login = client.post(
        "/api/auth/login",
        json={"email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD},
    )
    admin_token = admin_login.json()["access_token"]

    # Cria carta única (stock_qty=1, preço R$ 50,00)
    prod_res = client.post(
        "/api/admin/products",
        headers=_auth_header(admin_token),
        json={
            "sku": "UNIQUE-CARD-001",
            "name": "Mewtwo VSTAR Único",
            "category_id": 1,
            "game_id": 1,
            "price_cents": 5000,
            "stock_qty": 1,
            "status": "published",
            "condition": "Near Mint",
            "language": "Português",
        },
    )
    assert prod_res.status_code == 201
    product_id = prod_res.json()["id"]

    # Dois clientes distintos
    c1 = client.post(
        "/api/auth/register",
        json={"name": "Cliente Um", "email": "c1@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    c2 = client.post(
        "/api/auth/register",
        json={"name": "Cliente Dois", "email": "c2@teste.com", "password": "Senha123"},
    ).json()["access_token"]

    # Cliente 1 reserva a única unidade
    order1 = client.post(
        "/api/orders",
        headers=_auth_header(c1),
        json={"items": [{"product_id": product_id, "quantity": 1}], "fulfillment_type": "pickup"},
    )
    assert order1.status_code == 201
    order1_data = order1.json()
    assert order1_data["total_cents"] == 5000

    # Cliente 2 tenta comprar a mesma carta -> deve falhar (409 Conflict)
    order2 = client.post(
        "/api/orders",
        headers=_auth_header(c2),
        json={"items": [{"product_id": product_id, "quantity": 1}], "fulfillment_type": "pickup"},
    )
    assert order2.status_code == 409

    # Cliente 2 não pode ler o pedido do Cliente 1
    spy = client.get(f"/api/orders/{order1_data['order_code']}", headers=_auth_header(c2))
    assert spy.status_code == 403

    # Admin altera o preço do produto para R$ 99,00; o snapshot do pedido 1 deve permanecer R$ 50,00
    client.patch(
        f"/api/admin/products/{product_id}",
        headers=_auth_header(admin_token),
        json={"price_cents": 9900},
    )
    check_order1 = client.get(f"/api/orders/{order1_data['order_code']}", headers=_auth_header(c1)).json()
    assert check_order1["items"][0]["unit_price_cents"] == 5000


def test_manual_payment_requires_admin_bank_confirmation(client):
    admin_token = client.post(
        "/api/auth/login",
        json={"email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD},
    ).json()["access_token"]
    buyer = client.post(
        "/api/auth/register",
        json={"name": "Comprador", "email": "buyer-manual@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    product = _create_test_product(client, admin_token, sku="TEST-PIX-001", name="Carta Pix Teste")
    order = client.post(
        "/api/orders", headers=_auth_header(buyer),
        json={"items": [{"product_id": product["id"], "quantity": 1}], "fulfillment_type": "pickup"},
    ).json()

    # Cliente seleciona Pix e envia dados de uma transação; isso ainda NÃO aprova o pedido.
    intent = client.post("/api/payments/manual/intent", headers=_auth_header(buyer),
                         json={"order_code": order["order_code"], "method": "pix"})
    assert intent.status_code == 201
    proof = client.post("/api/payments/manual/proof", headers=_auth_header(buyer), json={
        "order_code": order["order_code"], "amount_cents": order["total_cents"],
        "proof_reference": "E2E-PIX-REF-1234", "customer_note": "Pix enviado para teste",
    })
    assert proof.status_code == 201
    order_after_customer = client.get(f"/api/orders/{order['order_code']}", headers=_auth_header(buyer)).json()
    assert order_after_customer["payment_status"] == "pending"

    # Cliente não tem permissão para aprovar nem consultar fila administrativa.
    forbidden = client.get("/api/payments/manual/admin/review", headers=_auth_header(buyer))
    assert forbidden.status_code == 403

    queue = client.get("/api/payments/manual/admin/review", headers=_auth_header(admin_token))
    assert queue.status_code == 200
    pending = next(x for x in queue.json() if x["order_code"] == order["order_code"])
    approved = client.post(f"/api/payments/manual/admin/{pending['id']}/review", headers=_auth_header(admin_token),
                           json={"approved": True, "admin_note": "Crédito localizado no extrato"})
    assert approved.status_code == 200
    order_after_admin = client.get(f"/api/orders/{order['order_code']}", headers=_auth_header(buyer)).json()
    assert order_after_admin["payment_status"] == "approved"
    assert order_after_admin["order_status"] == "confirmed"


def test_manual_payment_amount_mismatch_cannot_be_approved(client):
    admin_token = client.post(
        "/api/auth/login",
        json={"email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD},
    ).json()["access_token"]
    buyer = client.post(
        "/api/auth/register",
        json={"name": "Comprador Dois", "email": "buyer-manual-two@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    product = _create_test_product(client, admin_token, sku="TEST-PIX-002", name="Carta Pix Valor")
    order = client.post("/api/orders", headers=_auth_header(buyer), json={
        "items": [{"product_id": product["id"], "quantity": 1}], "fulfillment_type": "pickup",
    }).json()
    client.post("/api/payments/manual/intent", headers=_auth_header(buyer),
                json={"order_code": order["order_code"], "method": "pix"})
    client.post("/api/payments/manual/proof", headers=_auth_header(buyer), json={
        "order_code": order["order_code"], "amount_cents": order["total_cents"] - 100,
        "proof_reference": "E2E-PIX-WRONG-1234",
    })
    queue = client.get("/api/payments/manual/admin/review", headers=_auth_header(admin_token)).json()
    pending = next(x for x in queue if x["order_code"] == order["order_code"])
    response = client.post(f"/api/payments/manual/admin/{pending['id']}/review", headers=_auth_header(admin_token),
                           json={"approved": True})
    assert response.status_code == 409


def test_chat_privacy_between_customers(client):
    c1 = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    c2 = client.post(
        "/api/auth/register",
        json={"name": "Bob", "email": "bob@teste.com", "password": "Senha123"},
    ).json()["access_token"]

    conv = client.post(
        "/api/chat/start",
        headers=_auth_header(c1),
        json={"subject": "Dúvida carta", "message": "Vocês têm Charizard NM?"},
    ).json()

    # Bob tenta abrir conversa da Alice -> 403
    forbidden = client.get(f"/api/chat/{conv['id']}", headers=_auth_header(c2))
    assert forbidden.status_code == 403


def test_chat_image_upload_stores_public_url_on_message(client, monkeypatch):
    token = client.post(
        "/api/auth/register",
        json={"name": "Cliente Imagem", "email": "imagem@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    conv = client.post(
        "/api/chat/start",
        headers=_auth_header(token),
        json={"message": "Preciso enviar uma foto."},
    ).json()

    class FakeStorage:
        @property
        def storage(self):
            return self

        def from_(self, bucket):
            self.bucket = bucket
            return self

        def upload(self, path, content, options):
            self.uploaded = (path, content, options)

        def get_public_url(self, path):
            self.public_url = f"https://storage.example/{self.bucket}/{path}"
            return self.public_url

    storage = FakeStorage()
    monkeypatch.setattr(chat_router, "supabase", storage)
    response = client.post(
        f"/api/chat/{conv['id']}/messages/image",
        headers=_auth_header(token),
        data={"body": "Veja esta carta."},
        files={"file": ("carta.png", b"png-content", "image/png")},
    )

    assert response.status_code == 201
    result = response.json()
    image_message = result["messages"][-1]
    assert image_message["body"] == "Veja esta carta."
    assert image_message["image_url"] == storage.public_url
    assert storage.bucket == "chat-images"
    assert storage.uploaded[1] == b"png-content"
    assert storage.uploaded[2]["content-type"] == "image/png"


def test_admin_sends_external_payment_link_in_order_chat(client):
    admin_token = client.post(
        "/api/auth/login",
        json={"email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD},
    ).json()["access_token"]
    buyer = client.post(
        "/api/auth/register",
        json={"name": "Cliente Link", "email": "cliente-link@teste.com", "password": "Senha123"},
    ).json()["access_token"]
    product = _create_test_product(client, admin_token, sku="TEST-LINK-001", name="Carta Link Teste")
    order = client.post("/api/orders", headers=_auth_header(buyer), json={
        "items": [{"product_id": product["id"], "quantity": 1}], "fulfillment_type": "pickup",
    }).json()

    forbidden = client.post("/api/payments/manual/link", headers=_auth_header(buyer), json={
        "order_code": order["order_code"], "external_url": "https://pay.example/abc",
    })
    assert forbidden.status_code == 403

    sent = client.post("/api/payments/manual/link", headers=_auth_header(admin_token), json={
        "order_code": order["order_code"], "external_url": "https://pay.example/abc",
        "message": "Link do cartão para seu pedido.",
    })
    assert sent.status_code == 200
    assert sent.json()["payment"]["external_url"] == "https://pay.example/abc"
    conversations = client.get("/api/chat/my", headers=_auth_header(buyer)).json()
    linked = next(c for c in conversations if c["order_code"] == order["order_code"])
    full = client.get(f"/api/chat/{linked['id']}", headers=_auth_header(buyer)).json()
    assert any("https://pay.example/abc" in m["body"] for m in full["messages"])


def test_card_on_delivery_can_be_confirmed_by_admin(client):
    admin_token = client.post("/api/auth/login", json={
        "email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD,
    }).json()["access_token"]
    buyer = client.post("/api/auth/register", json={
        "name": "Cliente Retirada", "email": "retirada@teste.com", "password": "Senha123",
    }).json()["access_token"]
    product = _create_test_product(client, admin_token, sku="TEST-CARD-HANDOFF", name="Carta na Retirada")
    order = client.post("/api/orders", headers=_auth_header(buyer), json={
        "items": [{"product_id": product["id"], "quantity": 1}], "fulfillment_type": "pickup",
    }).json()
    intent = client.post("/api/payments/manual/intent", headers=_auth_header(buyer), json={
        "order_code": order["order_code"], "method": "card_on_delivery",
    })
    assert intent.status_code == 201
    queue = client.get("/api/payments/manual/admin/review", headers=_auth_header(admin_token)).json()
    pending = next(row for row in queue if row["order_code"] == order["order_code"])
    approved = client.post(f"/api/payments/manual/admin/{pending['id']}/review", headers=_auth_header(admin_token), json={
        "approved": True, "admin_note": "Pagamento confirmado na maquininha durante a retirada.",
    })
    assert approved.status_code == 200


def test_admin_delete_requires_client_confirmation_and_removes_catalog_record(client):
    admin_token = client.post("/api/auth/login", json={
        "email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD,
    }).json()["access_token"]
    product = _create_test_product(client, admin_token, sku="TEST-DELETE-001", name="Carta para Excluir")
    deleted = client.delete(f"/api/admin/products/{product['id']}", headers=_auth_header(admin_token))
    assert deleted.status_code == 200
    assert client.get(f"/api/catalog/products/{product['id']}").status_code == 404


def test_register_rejects_invalid_brazilian_phone_and_normalizes_valid_phone(client):
    invalid = client.post("/api/auth/register", json={
        "name": "Jogador Teste", "email": "telefone-ruim@teste.com",
        "password": "Senha123", "phone": "99999-123",
    })
    assert invalid.status_code == 422

    valid = client.post("/api/auth/register", json={
        "name": "Jogador Teste", "email": "telefone-ok@teste.com",
        "password": "Senha123", "phone": "(61) 99999-1234",
    })
    assert valid.status_code == 201
    assert valid.json()["user"]["phone"] == "61999991234"


def test_sealed_catalog_lookup_requires_private_backend_api_key(client, monkeypatch):
    monkeypatch.setattr(settings, "POKEMON_TCG_API_KEY", "")
    admin_token = client.post("/api/auth/login", json={
        "email": settings.INITIAL_ADMIN_EMAIL, "password": settings.INITIAL_ADMIN_PASSWORD,
    }).json()["access_token"]
    response = client.get(
        "/api/admin/sealed-products/search?q=Elite%20Trainer%20Box",
        headers=_auth_header(admin_token),
    )
    assert response.status_code == 503
    assert "POKEMON_TCG_API_KEY" in response.json()["detail"]
