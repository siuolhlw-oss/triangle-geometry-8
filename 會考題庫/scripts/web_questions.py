"""把命題器已算出的題幹、選項、小題和附圖寫成線上卷資料。"""

import re

from figures import render_svg


def math_text(text):
    """把命題模板中有明確邊界的根式、科學記號和分數改成 LaTeX。"""
    pattern = re.compile(
        r"\$[^$\n]+\$|(?P<scientific>\d+(?:\.\d+)?\s*×\s*\d+\s*的\s*-?\d+\s*次方)"
        r"|(?P<radical>\d*√(?:\d+|[A-Za-z]))|(?P<fraction>(?<![\d/])\d+/\d+(?![\d/]))"
    )

    def replace(match):
        value = match[0]
        if match.group("scientific"):
            coefficient, base, power = re.fullmatch(
                r"(\d+(?:\.\d+)?)\s*×\s*(\d+)\s*的\s*(-?\d+)\s*次方", value
            ).groups()
            return "$" + rf"{coefficient}\times {base}^{{{power}}}" + "$"
        if match.group("radical"):
            coefficient, radicand = value.split("√")
            return "$" + rf"{coefficient}\sqrt{{{radicand}}}" + "$"
        if match.group("fraction"):
            numerator, denominator = value.split("/")
            return "$" + rf"\frac{{{numerator}}}{{{denominator}}}" + "$"
        return value

    return pattern.sub(replace, text)


def text_block(stem, figure=None):
    block = {"stem": math_text(stem)}
    if not figure:
        return block
    kind = figure["kind"]
    if kind == "table":
        block["table"] = {
            "caption": " ".join(str(figure.get(key, "")).strip() for key in ("title", "note")).strip(),
            "headers": [math_text(str(cell)) for cell in figure["headers"]],
            "rows": [[math_text(str(cell)) for cell in row] for row in figure["rows"]],
        }
    elif kind == "dialog":
        dialogue = "\n".join(f"{turn['who']}：{turn['text']}" for turn in figure["turns"])
        block["stem"] += "\n\n" + math_text(dialogue)
    elif kind == "notice":
        lines = [figure.get("title", ""), *(line["text"] for line in figure["lines"]), figure.get("footnote", "")]
        block["stem"] += "\n\n" + math_text("\n".join(line for line in lines if line))
    else:
        svg = render_svg(figure)
        block["svg"] = svg[svg.index("<svg "):]
        block["figure_alt"] = str(figure.get("title") or "題目附圖")
    return block


def question_web(stem, figure=None, *, options=None, parts=None, passage_id=None):
    web = text_block(stem, figure)
    if options is not None:
        web["options"] = [math_text(option) for option in options]
    else:
        web["parts"] = [math_text(part) for part in parts or []]
    if passage_id:
        web["passage_id"] = passage_id
    return web
