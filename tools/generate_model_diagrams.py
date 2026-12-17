from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "figures/source"

# These entries preserve the fields, values, and operations in the original UML model.
MODELS = {
    "manager": {
        "class": "管理人员", "instance": "门店主管", "kind": "role",
        "fields": [("人员编号", "String", "M-01"), ("所属部门", "String", "运营部")],
        "methods": ["审核活动", "发布报价", "审批减免", "复核费用异议", "查看经营报表"],
    },
    "quote": {
        "class": "报价版本", "instance": "Q-018", "kind": "entity",
        "fields": [("版本编号", "String", "Q-018"), ("适用型号", "String", "B30"),
                   ("日租金", "Decimal", "120 元"), ("押金", "Decimal", "500 元"),
                   ("配送费", "Decimal", "20 元")],
        "methods": ["校验报价", "计算租金"],
        "results": {"计算租金": "Decimal"},
    },
    "operator": {
        "class": "运营人员", "instance": "器材专员", "kind": "role",
        "fields": [("人员编号", "String", "OP-03"), ("所属部门", "String", "运营部")],
        "methods": ["登记交付", "验收器材", "维护档案"],
    },
    "customer": {
        "class": "顾客", "instance": "李明", "kind": "role",
        "fields": [("顾客编号", "String", "G-01"), ("姓名", "String", "李明")],
        "methods": ["查询报价", "提交预约", "确认费用"],
    },
    "order": {
        "class": "订单", "instance": "R-001", "kind": "entity",
        "fields": [("订单编号", "String", "R-001"), ("租期", "DateRange", "12月3日至6日"),
                   ("签收时间", "DateTime", "12月3日 10:00"),
                   ("交还时间", "DateTime", "12月6日 10:00"),
                   ("计租时长", "Duration", "72 小时"), ("订单状态", "String", "已完成")],
        "methods": ["办理续租", "取消订单"],
    },
    "schedule": {
        "class": "档期占用", "instance": "S-02", "kind": "entity",
        "fields": [("档期编号", "String", "S-02"), ("开始时间", "DateTime", "12月3日 08:00"),
                   ("结束时间", "DateTime", "12月6日 15:00"),
                   ("占用时长", "Duration", "79 小时"), ("占用状态", "String", "已释放")],
        "methods": ["检查冲突", "释放档期"],
        "results": {"检查冲突": "Boolean"},
    },
    "asset": {
        "class": "实物档案", "instance": "B-023", "kind": "entity",
        "fields": [("实物编号", "String", "B-023"), ("器材型号", "String", "B30"),
                   ("器材类别", "String", "微单机身"),
                   ("随附配件", "String[*]", "电池、充电器"),
                   ("器材状态", "String", "可租")],
        "methods": ["核对配件", "更新状态"],
    },
    "support": {
        "class": "客服", "instance": "客服专员", "kind": "role",
        "fields": [("人员编号", "String", "CS-02"), ("所属部门", "String", "客服部")],
        "methods": ["协调换件", "受理费用异议", "初核费用"],
    },
    "settlement": {
        "class": "结算单", "instance": "JS-01", "kind": "entity",
        "fields": [("结算编号", "String", "JS-01"), ("租金", "Decimal", "360 元"),
                   ("配送费", "Decimal", "20 元"), ("扣款金额", "Decimal", "0 元"),
                   ("押金退款", "Decimal", "500 元"), ("净收款", "Decimal", "380 元")],
        "methods": ["核定扣款", "计算净收款"],
        "results": {"计算净收款": "Decimal"},
    },
    "inspection": {
        "class": "归还/验收记录", "instance": "I-01", "kind": "entity",
        "fields": [("记录编号", "String", "I-01"), ("交还时间", "DateTime", "12月6日 10:00"),
                   ("返库时间", "DateTime", "12月6日 13:00"),
                   ("验收时间", "DateTime", "12月6日 15:00"),
                   ("验收结果", "String", "合格")],
        "methods": ["登记归还", "记录验收结果"],
    },
}

# The displayed multiplicities and association names match the fourteen-row relation table.
RELATIONS = {
    "manager_quote": ("manager", "报价发布", "1", "0..*", "quote"),
    "quote_order": ("quote", "计价依据", "1..*", "0..*", "order"),
    "operator_order": ("operator", "交付经办", "0..*", "0..*", "order"),
    "operator_asset": ("operator", "档案维护", "0..*", "0..*", "asset"),
    "customer_order": ("customer", "租赁预约", "1", "0..*", "order"),
    "order_schedule": ("order", "预约档期", "0..1", "0..*", "schedule"),
    "schedule_asset": ("schedule", "占用时段", "0..*", "1", "asset"),
    "order_asset": ("order", "实租器材", "0..*", "0..*", "asset"),
    "support_order": ("support", "换件协调", "0..*", "0..*", "order"),
    "order_settlement": ("order", "费用结算", "1", "0..1", "settlement"),
    "order_inspection": ("order", "归还记录", "1", "0..*", "inspection"),
    "asset_inspection": ("asset", "验收对象", "1", "0..*", "inspection"),
    "support_settlement": ("support", "异议初核", "0..*", "0..*", "settlement"),
    "settlement_inspection": ("settlement", "扣款依据", "0..1", "0..*", "inspection"),
}

DOMAINS = (
    {
        "name": "推广与预约",
        "top": ("manager", "quote", "customer"),
        "bottom": ("order", "schedule", "asset"),
        "links": ("manager_quote", "quote_order", "customer_order", "order_schedule", "schedule_asset"),
    },
    {
        "name": "交付与在租管理",
        "top": ("operator", "customer", "support"),
        "bottom": ("order", "asset", "schedule"),
        "links": ("operator_order", "operator_asset", "order_asset", "order_schedule", "schedule_asset",
                  "support_order", "customer_order"),
    },
    {
        "name": "归还与租后服务",
        "top": ("customer", "support", "asset"),
        "bottom": ("order", "settlement", "inspection"),
        "links": ("customer_order", "support_order", "asset_inspection", "order_settlement",
                  "order_inspection", "support_settlement", "settlement_inspection", "order_asset"),
    },
    {
        "name": "运营管理",
        "top": ("manager", "quote", "operator"),
        "bottom": ("order", "asset"),
        "links": ("manager_quote", "quote_order", "operator_order", "operator_asset", "order_asset"),
    },
)

NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)


def node(tag, **attrs):
    return ET.Element(f"{{{NS}}}{tag}", {key.replace("_", "-"): str(value) for key, value in attrs.items()})


def add_text(parent, text, x, y, size, *, bold=False, anchor="start", class_name=None):
    attrs = {"x": str(x), "y": str(y), "font-size": str(size),
             "text-anchor": anchor, "font-family": "ReportSans"}
    if bold:
        attrs["font-weight"] = "bold"
    if class_name:
        attrs["class"] = class_name
    element = ET.SubElement(parent, f"{{{NS}}}text", attrs)
    element.text = text
    return element


def box_height(model, class_view):
    field_bottom = 48 + 20 * len(model["fields"])
    return field_bottom + (12 + 20 * len(model["methods"]) if class_view else 0)


def draw_box(parent, key, center, class_view):
    model = MODELS[key]
    center_x, center_y = center
    height = box_height(model, class_view)
    x, y, width = center_x - 106, center_y - height / 2, 212
    group = ET.SubElement(parent, f"{{{NS}}}g", {"transform": f"translate({x:g} {y:g})"})
    ET.SubElement(group, f"{{{NS}}}rect", {"x": "0", "y": "0", "width": str(width), "height": f"{height:g}",
                   "fill": "#FFFFCC", "stroke": "#AE365A", "stroke-width": "1.35"})
    ET.SubElement(group, f"{{{NS}}}line", {"x1": "0", "y1": "36", "x2": str(width), "y2": "36",
                   "stroke": "#AE365A", "stroke-width": "1"})

    if class_view:
        add_text(group, model["class"], 106, 23, 16.6, bold=True, anchor="middle")
        field_bottom = 48 + 20 * len(model["fields"])
        ET.SubElement(group, f"{{{NS}}}line", {"x1": "0", "y1": str(field_bottom), "x2": str(width),
                       "y2": str(field_bottom), "stroke": "#AE365A", "stroke-width": "1"})
    else:
        label = f"{model['instance']}：{model['class']}"
        title = add_text(group, label, 106, 23, 15.5, bold=True, anchor="middle")
        title.set("text-decoration", "underline")

    for index, (name, kind, value) in enumerate(model["fields"]):
        baseline = 52 + index * 20
        if class_view:
            add_text(group, "−", 12, baseline, 14.4, anchor="middle")
            add_text(group, f"{name} : {kind}", 23, baseline, 14.4)
        else:
            add_text(group, f"{name} = {value}", 9, baseline, 14.1)

    if class_view:
        for index, method in enumerate(model["methods"]):
            baseline = 48 + 20 * len(model["fields"]) + 28 + 20 * index
            add_text(group, "+", 12, baseline, 14.4, anchor="middle")
            result = model.get("results", {}).get(method)
            signature = f"+{method}(){' : ' + result if result else ''}"
            add_text(group, signature[1:], 23, baseline, 14.4)
    return {"x": x, "y": y, "width": width, "height": height, "cx": center_x, "cy": center_y}


def edge_path(parent, d):
    ET.SubElement(parent, f"{{{NS}}}path", {"d": d, "fill": "none", "stroke": "#A13C5C",
                   "stroke-width": "1.2", "stroke-linecap": "butt", "stroke-linejoin": "miter"})


def edge_label(parent, text, x, y):
    group = ET.SubElement(parent, f"{{{NS}}}g", {})
    width = max(len(text), 2) * 15 + 8
    ET.SubElement(group, f"{{{NS}}}rect", {"x": f"{x - width / 2:g}", "y": f"{y - 17:g}",
                   "width": f"{width:g}", "height": "20", "fill": "white"})
    add_text(group, text, x, y, 14.4, anchor="middle")


def multiplicity(parent, text, x, y, anchor="start"):
    add_text(parent, text, x, y, 13.7, anchor=anchor)


def draw_relation(parent, relation, positions, top, lane_index, ports):
    left_key, name, left_count, right_count, right_key = relation
    left, right = positions[left_key], positions[right_key]
    left_is_top, right_is_top = left_key in top, right_key in top
    if left_is_top != right_is_top:
        upper = left if left_is_top else right
        lower = right if left_is_top else left
        upper_key = left_key if left_is_top else right_key
        lower_key = right_key if left_is_top else left_key
        start_x, start_y = upper["cx"] + ports[upper_key], upper["y"] + upper["height"]
        end_x, end_y = lower["cx"] + ports[lower_key], lower["y"]
        lane_y = 316 + 34 * lane_index
        edge_path(parent, f"M {start_x:g} {start_y:g} V {lane_y:g} H {end_x:g} V {end_y:g}")
        label_x = (start_x + end_x) / 2 if abs(start_x-end_x)>130 else max(start_x,end_x)+51
        edge_label(parent, name, label_x, lane_y - 5)
        upper_count = left_count if upper_key == left_key else right_count
        lower_count = right_count if lower_key == right_key else left_count
        multiplicity(parent, upper_count, start_x + 5, start_y + 18)
        multiplicity(parent, lower_count, end_x + 5, end_y - 6)
        return

    if left["cx"] <= right["cx"]:
        start, end = left, right
        start_count, end_count = left_count, right_count
    else:
        start, end = right, left
        start_count, end_count = right_count, left_count
    if end["cx"] - start["cx"] > 400:
        sx, sy = start["cx"], start["y"] + start["height"]
        ex, ey = end["cx"], end["y"] + end["height"]
        line_y = max(box["y"] + box["height"] for box in positions.values()) + 35
        edge_path(parent, f"M {sx:g} {sy:g} V {line_y:g} H {ex:g} V {ey:g}")
        edge_label(parent, name, (sx + ex) / 2, line_y - 6)
        multiplicity(parent, start_count, sx + 6, sy + 17)
        multiplicity(parent, end_count, ex - 6, ey + 17, "end")
        return
    start_x = start["x"] + start["width"]
    end_x = end["x"]
    line_y = start["cy"] if abs(start["cy"] - end["cy"]) < 1 else (start["cy"] + end["cy"]) / 2
    edge_path(parent, f"M {start_x:g} {line_y:g} H {end_x:g}")
    edge_label(parent, name, (start_x + end_x) / 2, line_y - 8)
    multiplicity(parent, start_count, start_x + 5, line_y + 16)
    multiplicity(parent, end_count, end_x - 5, line_y + 16, "end")


def make_diagram(index, domain, class_view):
    view_name = "类图" if class_view else "对象图"
    file_name = f"model-domain-{index:02d}-{'class' if class_view else 'object'}"
    svg = ET.Element(f"{{{NS}}}svg", {
        "width": "938", "height": "750", "viewBox": "0 0 938 750",
        "role": "img", "aria-labelledby": "title description",
        "font-family": "ReportSans",
    })
    title = ET.SubElement(svg, f"{{{NS}}}title", {"id": "title"})
    title.text = f"{domain['name']}功能域{view_name}"
    desc = ET.SubElement(svg, f"{{{NS}}}desc", {"id": "description"})
    desc.text = f"摄影器材租赁系统{domain['name']}功能域的 UML {view_name}，包含对应角色、实体、属性、操作及多重性。"
    style = ET.SubElement(svg, f"{{{NS}}}style", {})
    style.text = (
        '@font-face{font-family:"ReportSans";src:url("../../fonts/ReportSans-Regular.otf")} '
        '@font-face{font-family:"ReportSans";src:url("../../fonts/ReportSans-Bold.otf");font-weight:bold} '
        'text{fill:#19232C}'
    )
    edges = ET.SubElement(svg, f"{{{NS}}}g", {"class": "relationships"})
    positions = {}
    columns = (130, 469, 808)
    top_positions = {key: (columns[index], 132) for index, key in enumerate(domain["top"])}
    bottom_columns = columns if len(domain["bottom"]) == 3 else (130,808)
    bottom_positions = {key: (bottom_columns[index], 586) for index, key in enumerate(domain["bottom"])}
    slots = {**top_positions, **bottom_positions}
    for key, center in slots.items():
        height = box_height(MODELS[key], class_view)
        positions[key] = {"x": center[0] - 106, "y": center[1] - height / 2,
                          "width": 212, "height": height, "cx": center[0], "cy": center[1]}
    cross = [link for link in domain["links"] if (RELATIONS[link][0] in domain["top"]) !=
             (RELATIONS[link][4] in domain["top"])]
    ports = {}
    for key in slots:
        links = [link for link in cross if key in (RELATIONS[link][0], RELATIONS[link][4])]
        links.sort(key=lambda link: slots[RELATIONS[link][4] if key == RELATIONS[link][0] else RELATIONS[link][0]][0])
        for rank, link in enumerate(links):
            ports.setdefault(link, {})[key] = (rank - (len(links) - 1)/2) * 46
    for link in domain["links"]:
        draw_relation(edges, RELATIONS[link], positions, domain["top"],
                      cross.index(link) if link in cross else 0, ports.get(link, {}))

    boxes = ET.SubElement(svg, f"{{{NS}}}g", {"class": "classes"})
    for key, center in slots.items():
        positions[key] = draw_box(boxes, key, center, class_view)

    ET.indent(svg)
    ET.ElementTree(svg).write(SOURCE / f"{file_name}.svg", encoding="utf-8", xml_declaration=True)
    return file_name


files = []
for index, domain in enumerate(DOMAINS, start=1):
    for class_view in (False, True):
        files.append(make_diagram(index, domain, class_view))

# Verify that each original model type occurs in at least one of the four object and class views.
assert {key for domain in DOMAINS for key in domain["top"] + domain["bottom"]} == set(MODELS)
assert set(RELATIONS).issubset({link for domain in DOMAINS for link in domain["links"]})
print("Generated eight editable, font-aware SVG model views.")
print("\n".join(files))

\n