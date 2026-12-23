.PHONY: start build-start stop update desktop menu doctor uninstall logs status health verify

start:
	./scripts/linux/start.sh

build-start:
	./scripts/linux/start.sh --build

stop:
	./scripts/linux/stop.sh

update:
	./scripts/linux/update.sh

desktop:
	./scripts/linux/install-desktop.sh

menu:
	./scripts/linux/menu.sh

doctor:
	./scripts/linux/doctor.sh

uninstall:
	./scripts/linux/uninstall-desktop.sh

logs:
	docker compose logs -f --tail=100

status:
	docker compose ps

health:
	@curl -fsS http://127.0.0.1:$${PORT:-8080}/healthz && echo " - OK"

verify:
	npm run typecheck && npm test && npm run build && bash -n LumaDraw.sh scripts/linux/*.sh
