# DocPrune 中文论文精读站

围绕 **DocPrune: Efficient Document Question Answering via Background, Question, and Comprehension-aware Token Pruning**（Joonmyung Choi et al., CVPR 2026，[CVF Open Access PDF](https://openaccess.thecvf.com/content/CVPR2026/papers/Choi_DocPrune_Efficient_Document_Question_Answering_via_Background_Question_and_Comprehension-aware_CVPR_2026_paper.pdf)｜[补充材料](https://openaccess.thecvf.com/content/CVPR2026/supplemental/Choi_DocPrune_Efficient_Document_CVPR_2026_supplemental.pdf)｜[官方代码](https://github.com/mlvlab/DOCPRUNE)）制作的独立中文教学网页。

**在线访问**：<https://imyuu-dev.github.io/docprune-study/>

## 内容与结构

全站以同一张简化课表（寻找周五机器人实验课教室 `C307`）贯穿 6 章，区分论文实测、教学模拟与扩展设想：

- `index.html`：C307 寻路热身、30 秒名词速查、六章学习路线与 Fig. 7 全景总图导航。
- `chapters/ch1.html`：OCR / 文档解析 / DocVQA 区分、图像分块与视觉 Token、两阶段公式 (1)–(2)。
- `chapters/ch2.html`：FastV 四页对照、TFLOPs / samples/s / 延迟辨析、§2 三大观察与 Fig. 7 串讲。
- `chapters/ch3.html`：BTP 像素底色裁剪（含 100 像素边界算例交互）与 QTP 跨阶段复用、插值、平滑及宽表移远交互。
- `chapters/ch4.html`：Fig. 4–6 浅层失效诊断、末位 L2 范数经验代理、CTP 两步解耦交互与 Fig. 10 样例校勘。
- `chapters/ch5.html`：Table 2 主结果与 DivPrune 反例、Table 5 逐步消融与回落、Table 6 触发信号对照及 Table 4 边界。
- `chapters/ch6.html`：宽表远端答案风险、同预算同行保护公平实验设想（论文未实施）、Pareto 思路与双栏手册迁移终测。

## 目录说明

- `assets/styles.css`：暖纸 × 真·液态玻璃排版与响应式样式，含原生 `<dialog>` 灯箱与移动端抽屉。
- `assets/app.js`：目录折叠、本机 `localStorage` 掌握进度（键名 `docprune-study-progress-v1`）、总图定位与章节自测。
- `assets/widgets.js`：C307 热身、BTP 逐像素重算、QTP 向量手算与高斯平滑热图、CTP 逐层触发模拟。
- `assets/diagrams/`：5 张自包含中文教学 SVG 图解。
- `assets/paper/`：论文原图裁片与 [来源说明](assets/paper/README.md)（本仓库不上传论文 PDF 原件、课程 PPT 或私人汇报脚本）。

## 本地预览

纯静态 HTML / CSS / JavaScript，无需构建工具。可直接打开 `index.html`，或运行：

```bash
python -m http.server 8080 --bind 127.0.0.1
```

访问 `http://127.0.0.1:8080/`。

## 资料与版权说明

- 论文事实、图表与实验数据均核对自 CVPR 2026 正式论文 PDF、补充材料 PDF 与作者公开的 Apache 2.0 仓库 `mlvlab/DOCPRUNE`。
- 站点中的教学课表、BTP/QTP/CTP 交互读数均标明“教学模拟”；第 6 章的同行远端保护方案标明为待验证的研究设想。
- 本站仅作个人非商业学术学习与课堂辅助，不代表原作者立场；若涉原图版权问题请联系移除。
- 部署方式：GitHub Pages，从 `main` 分支根目录直接发布（保留 `.nojekyll`）。
