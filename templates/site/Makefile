MESSAGE ?= 更新博客

.DEFAULT_GOAL := help

.PHONY: help new cover embed skill prepare dev check diff build engine update

unexport TITLE SLUG DIR URL FILE
export GARDEN_NEW_TITLE := $(value TITLE)
export GARDEN_NEW_SLUG := $(value SLUG)
export GARDEN_NEW_DIR := $(value DIR)
export GARDEN_EMBED_URL := $(value URL)
export GARDEN_CHECK_FILE := $(value FILE)

help:
	@printf "%s\n" "Garden 常用命令：" "  make new                 依次询问标题、文件名和目录，创建文章草稿" '  make new TITLE="文章标题" SLUG=my-post DIR=writing  一次传入，不再提问' "  make cover               用文件选择器选图片和博文，压成不足 300KB 的 JPEG 封面" '  make cover IMAGE=图片 POST=文章.md  一次传入，不再提问' "  make embed               询问链接，打印可粘贴的规范化地址" '  make embed URL="https://www.youtube.com/watch?v=..."  一次传入，不再提问' "  make skill               安装可交互图表 skill" "  make dev                 安装依赖并本地预览" "  make check               全量严格预检后 sync/build；FILE=路径 只限制预检" "  make check diff          只检查 Git 改动的 Markdown，不构建/跑全套测试" "  make build               构建公开站点" "  make engine              将 hd-garden 升到 npm 最新版；纯升级时提交并推送" '  make engine VERSION=0.15.2  升到指定已发布版本（有其它 diff 则只升级不发布）' "  make update              检查、提交并触发自动发布"

new: prepare
	npx garden new

cover:
	@node scripts/compress-cover.mjs "$(IMAGE)" "$(POST)"

embed:
	@npx garden embed

skill: prepare
	npx garden skill

prepare:
	@if [ ! -d node_modules ]; then npm install; fi

dev: prepare
	npx garden dev

# Parse goals once: even make -j check diff runs only one diff preflight.
ifneq ($(filter diff,$(MAKECMDGOALS)),)
check:
	npx --no-install garden verify --diff
diff: check
else
check: prepare
	npx --no-install garden verify
	npx garden sync && npx garden build
endif

build: prepare
	npx garden build

# Official registry only. Commits and pushes only when the tree is a pure engine bump.
engine:
	npx --no-install garden engine "$(if $(VERSION),$(VERSION),latest)"
	$(MAKE) skill
	$(MAKE) check
	npx --no-install garden engine --publish

update:
	@if git diff --quiet && git diff --cached --quiet && [ -z "$$(git ls-files --others --exclude-standard)" ]; then \
		echo "没有需要发布的改动"; \
	else \
		$(MAKE) check && \
		git add -A && \
		git commit -m "$(MESSAGE)" && \
		git push origin HEAD; \
	fi
