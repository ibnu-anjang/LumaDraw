.PHONY: start build-start stop update desktop menu logs status health verify

start:
	./start.sh

build-start:
	./start.sh --build

stop:
	./stop.sh

update:
	./scripts/update.sh

desktop:
	./scripts/install-desktop.sh

menu:
	./scripts/desktop-menu.sh

logs:
	docker compose logs -f --tail=100

status:
	docker compose ps

health:
	@curl -fsS http://127.0.0.1:$${PORT:-8080}/healthz && echo " - OK"

verify:
	npm run typecheck && npm run build
