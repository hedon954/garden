MESSAGE ?= 更新博客

.DEFAULT_GOAL := help

.PHONY: help new embed skill prepare dev check diff build update

# Pass literal user input via environment, never interpolate it into shell code.
unexport TITLE SLUG DIR URL FILE
export GARDEN_NEW_TITLE := $(value TITLE)
export GARDEN_NEW_SLUG := $(value SLUG)
export GARDEN_NEW_DIR := $(value DIR)
export GARDEN_EMBED_URL := $(value URL)
export GARDEN_CHECK_FILE := $(value FILE)

help:
	@printf "%s\n" "Garden 常用命令：" "  make new                 依次询问标题、文件名和目录，创建文章草稿" '  make new TITLE="文章标题" SLUG=my-post DIR=writing  一次传入，不再提问' "  make embed               询问链接，打印可粘贴的规范化地址" '  make embed URL="https://www.youtube.com/watch?v=..."  一次传入，不再提问' "  make skill               安装可交互图表 skill" "  make dev                 首次准备并本地预览" "  make check               全量严格预检后 lint/测试；FILE=路径 只限制预检" "  make check diff          只检查 Git 改动的 Markdown，不构建/跑全套测试" "  make build               构建公开站点" "  make update              检查、提交并触发自动发布" "  make update MESSAGE=\"新增一篇文章\"  自定义提交说明"

new:
	@node scripts/new-post.mjs

embed:
	@node scripts/fetch-embed.mjs

skill:
	@node bin/garden.mjs skill

prepare:
	@if [ ! -d node_modules ]; then npm ci; fi

dev: prepare
	node bin/garden.mjs dev

# Parse goals once: even make -j check diff runs only one diff preflight.
ifneq ($(filter diff,$(MAKECMDGOALS)),)
check:
	node bin/garden.mjs verify --diff
diff: check
else
check:
	node bin/garden.mjs verify
	npm run lint && npm test
endif

build:
	node bin/garden.mjs build

update:
	@if git diff --quiet && git diff --cached --quiet && [ -z "$$(git ls-files --others --exclude-standard)" ]; then \
		echo "没有需要发布的改动"; \
	else \
		$(MAKE) check && \
		git add -A && \
		git commit -m "$(MESSAGE)" && \
		git push origin HEAD; \
	fi
