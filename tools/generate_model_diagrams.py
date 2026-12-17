from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "figures/source"
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)


def model(name, instance, fields, *operations):
    return name, instance, fields, operations


# One definition per type keeps shared objects and classes consistent between views.
MODELS = {
    "manager": model("管理人员", "门店主管", [
        ("人员编号", "String", "M-01"), ("所属部门", "String", "运营部"),
    ], "审核活动", "发布报价", "审批减免", "复核费用异议", "查看经营报表"),
    "operator": model("运营人员", "器材专员", [
        ("人员编号", "String", "OP-03"), ("所属部门", "String", "运营部"),
    ], "配置活动", "登记交付", "验收器材", "维护档案"),
    "customer": model("顾客", "李明", [
        ("顾客编号", "String", "G-01"), ("姓名", "String", "李明"),
    ], "查询报价", "提交预约", "确认费用", "提交评价"),
    "support": model("客服", "客服专员", [
        ("人员编号", "String", "CS-02"), ("所属部门", "String", "客服部"),
    ], "协调换件", "受理费用异议", "初核费用"),
    "campaign": model("活动版本", "A-01", [
        ("版本编号", "String", "A-01"), ("活动名称", "String", "周末外拍"),
        ("有效期", "DateRange", "12月1日至7日"), ("审核状态", "String", "已通过"),
    ], "登记审核", "检查有效期 : Boolean"),
    "visit": model("访问记录", "V-01", [
        ("访问编号", "String", "V-01"), ("渠道", "String", "活动链接"),
        ("访问时间", "DateTime", "12月2日 14:00"),
    ], "记录访问", "校验来源 : Boolean"),
    "quote": model("报价版本", "Q-018", [
        ("版本编号", "String", "Q-018"), ("日租金", "Decimal", "120 元"),
        ("押金", "Decimal", "500 元"), ("配送费", "Decimal", "20 元"),
        ("生效日期", "Date", "12月1日"),
    ], "校验报价", "计算租金 : Decimal"),
    "order": model("订单", "R-001", [
        ("订单编号", "String", "R-001"), ("租期", "DateRange", "12月3日至6日"),
        ("签收时间", "DateTime", "12月3日 10:00"), ("交还时间", "DateTime", "12月6日 10:00"),
        ("计租时长", "Duration", "72 小时"), ("订单状态", "String", "已完成"),
    ], "确认预约", "办理续租", "取消订单"),
    "schedule": model("档期占用", "S-02", [
        ("档期编号", "String", "S-02"), ("开始时间", "DateTime", "12月3日 08:00"),
        ("结束时间", "DateTime", "12月6日 15:00"), ("占用时长", "Duration", "79 小时"),
        ("占用状态", "String", "已释放"),
    ], "检查冲突 : Boolean", "确认占用", "释放档期"),
    "equipment": model("型号档案", "B30", [
        ("型号编号", "String", "B30"), ("类别", "String", "微单机身"),
    ], "维护规格", "检查配件适配 : Boolean"),
    "asset": model("实物档案", "B-023", [
        ("实物编号", "String", "B-023"), ("器材型号", "String", "B30"),
        ("器材类别", "String", "微单机身"), ("随附配件", "String[*]", "电池、充电器"),
        ("器材状态", "String", "可租"),
    ], "核对配件", "更新状态"),
    "demand": model("需求登记", "D-01", [
        ("需求编号", "String", "D-01"), ("原选型号", "String", "A20"),
        ("所需租期", "DateRange", "12月3日至5日"), ("处理结果", "String", "改租 B30"),
    ], "登记缺货", "记录后续选择"),
    "delivery": model("交付清单", "HJ-01", [
        ("清单编号", "String", "HJ-01"), ("交付明细", "DeliveryItem[*]", "MX-01（B-023）"),
        ("交付方式", "String", "配送"), ("随附配件", "String[*]", "电池、充电器"),
        ("签收结果", "String", "已签收"),
    ], "核对实物", "记录签收", "登记异常"),
    "change": model("变更申请", "BG-01", [
        ("申请编号", "String", "BG-01"), ("变更类型", "String", "续租"),
        ("原还期", "DateTime", "12月5日 10:00"), ("新还期", "DateTime", "12月6日 10:00"),
        ("补款", "Decimal", "120 元"), ("处理结果", "String", "已生效"),
    ], "校验新档期", "核实差额", "登记处理结果"),
    "exception": model("履约异常待办", "YC-01", [
        ("待办编号", "String", "YC-01"), ("原预留实物", "String", "B-017"),
        ("异常原因", "String", "未按时返库"), ("替代实物", "String", "B-023"),
        ("处理结果", "String", "换件已确认"),
    ], "登记方案", "记录顾客确认"),
    "task": model("任务", "T-01", [
        ("任务编号", "String", "T-01"), ("任务类型", "String", "取回"),
        ("计划时间", "DateTime", "12月6日 10:00"), ("进度", "String", "已完成"),
    ], "调整安排", "更新进度"),
    "inspection": model("归还/验收记录", "I-01", [
        ("记录编号", "String", "I-01"), ("交还时间", "DateTime", "12月6日 10:00"),
        ("返库时间", "DateTime", "12月6日 13:00"), ("验收时间", "DateTime", "12月6日 15:00"),
        ("验收结果", "String", "合格"),
    ], "登记归还", "记录验收结果"),
    "settlement": model("结算单", "JS-01", [
        ("结算编号", "String", "JS-01"), ("租金", "Decimal", "360 元"),
        ("配送费", "Decimal", "20 元"), ("扣款金额", "Decimal", "0 元"),
        ("押金退款", "Decimal", "500 元"), ("净收款", "Decimal", "380 元"),
        ("结算状态", "String", "已结清"),
    ], "核定扣款", "计算净收款 : Decimal"),
    "dispute": model("费用异议记录", "FY-01", [
        ("异议编号", "String", "FY-01"), ("争议费用项", "String", "配送费"),
        ("初核依据", "String[*]", "报价、配送记录"), ("处理结果", "String", "确认 20 元"),
    ], "记录初核", "记录复核"),
    "transaction": model("交易流水", "JY-01", [
        ("交易编号", "String", "JY-01"), ("交易类别", "String", "首付款"),
        ("金额", "Decimal", "760 元"), ("状态", "String", "已核实"),
    ], "核实交易", "关联原交易"),
    "review": model("评价", "PJ-01", [
        ("评价编号", "String", "PJ-01"), ("交付明细编号", "String", "MX-01"),
        ("对应实物", "String", "B-023"),
        ("拍摄用途", "String", "户外拍摄"), ("适用程度", "String", "适用"),
    ], "校验评价资格", "更新评价"),
    "report": model("经营报表", "BB-01", [
        ("查询编号", "String", "BB-01"), ("统计期间", "DateRange", "12月1日至7日"),
        ("统计范围", "String", "全部型号"), ("查询结果", "String", "可查业务明细"),
    ], "按渠道汇总", "汇总收支", "统计档期", "统计缺货"),
}


# A relation lists the multiplicity at each end, in the same order as its two types.
DOMAINS = (
    ("推广与预约", (
        ("manager", "campaign", "visit"),
        ("quote", "order", "customer"),
        ("equipment", "schedule", "demand"),
        ("asset", None, None),
    ), (
        ("manager", "审核活动", "0..1", "0..*", "campaign"),
        ("campaign", "活动访问", "1", "0..*", "visit"),
        ("visit", "访问顾客", "0..*", "0..1", "customer"),
        ("visit", "推广来源", "0..1", "0..*", "order"),
        ("manager", "报价发布", "1", "0..*", "quote"),
        ("quote", "计价依据", "1..*", "0..*", "order"),
        ("customer", "租赁预约", "1", "0..*", "order"),
        ("quote", "适用型号", "0..*", "1", "equipment"),
        ("customer", "登记需求", "1", "0..*", "demand"),
        ("order", "预约档期", "0..1", "0..*", "schedule"),
        ("asset", "所属型号", "0..*", "1", "equipment"),
        ("schedule", "占用时段", "0..*", "1", "asset"),
    )),
    ("交付与在租管理", (
        ("support", "exception", "operator"),
        ("customer", "order", "delivery"),
        ("change", "schedule", "asset"),
        ("task", None, None),
    ), (
        ("support", "受理异常", "0..1", "0..*", "exception"),
        ("exception", "受影响订单", "0..*", "1", "order"),
        ("customer", "租赁预约", "1", "0..*", "order"),
        ("operator", "交付经办", "0..*", "0..*", "delivery"),
        ("order", "交付记录", "1", "0..*", "delivery"),
        ("delivery", "实租器材", "0..*", "1..*", "asset"),
        ("customer", "申请变更", "1", "0..*", "change"),
        ("change", "变更订单", "0..*", "1", "order"),
        ("change", "调整任务", "0..*", "0..*", "task"),
        ("order", "预约档期", "0..1", "0..*", "schedule"),
        ("schedule", "占用时段", "0..*", "1", "asset"),
    )),
    ("归还与租后服务", (
        ("support", "dispute", "transaction"),
        ("customer", "settlement", "order"),
        ("review", "inspection", "delivery"),
        (None, "asset", None),
    ), (
        ("support", "异议初核", "0..1", "0..*", "dispute"),
        ("dispute", "结算异议", "0..*", "1", "settlement"),
        ("transaction", "订单交易", "0..*", "1", "order"),
        ("customer", "费用确认", "1", "0..*", "settlement"),
        ("order", "费用结算", "1", "0..1", "settlement"),
        ("order", "交付记录", "1", "0..*", "delivery"),
        ("order", "归还记录", "1", "0..*", "inspection"),
        ("settlement", "扣款依据", "0..1", "0..*", "inspection"),
        ("customer", "提交评价", "1", "0..*", "review"),
        ("delivery", "验收依据", "1", "0..*", "inspection"),
        ("inspection", "验收对象", "0..*", "1", "asset"),
        ("review", "实物评价", "0..*", "1", "asset"),
    )),
    ("运营管理", (
        ("operator", "asset", "equipment"),
        ("schedule", "order", "quote"),
        ("demand", "report", "manager"),
        ("visit", "transaction", None),
    ), (
        ("operator", "档案维护", "0..*", "0..*", "asset"),
        ("asset", "所属型号", "0..*", "1", "equipment"),
        ("schedule", "占用时段", "0..*", "1", "asset"),
        ("quote", "适用型号", "0..*", "1", "equipment"),
        ("quote", "计价依据", "1..*", "0..*", "order"),
        ("order", "预约档期", "0..1", "0..*", "schedule"),
        ("demand", "缺货明细", "0..*", "0..*", "report"),
        ("manager", "报表查询", "1", "0..*", "report"),
        ("manager", "报价发布", "1", "0..*", "quote"),
        ("order", "成交明细", "0..*", "0..*", "report"),
        ("transaction", "收支明细", "0..*", "0..*", "report"),
        ("visit", "推广明细", "0..*", "0..*", "report"),
        ("schedule", "利用明细", "0..*", "0..*", "report"),
    )),
)


def add(parent, tag, **attrs):
    return ET.SubElement(parent, f"{{{NS}}}{tag}", {
        key.replace("_", "-"): str(value) for key, value in attrs.items()
    })


def text(parent, value, x, y, size, **attrs):
    add(parent, "text", x=x, y=y, font_size=size, **attrs).text = value


BOX_WIDTH = 228
ROW_GAP = 80
COLUMNS = (130, 467, 804)


def box_height(key, class_view):
    _, _, fields, operations = MODELS[key]
    return 42 + 20 * len(fields) + (10 + 20 * len(operations) if class_view else 0)


def draw_box(parent, key, box, class_view):
    name, instance, fields, operations = MODELS[key]
    x, y, height = box
    group = add(parent, "g", id=key, transform=f"translate({x} {y})")
    add(group, "rect", width=BOX_WIDTH, height=height, fill="#FFFFCC",
        stroke="#AE365A", stroke_width=1.35)
    add(group, "path", d=f"M 0 34 H {BOX_WIDTH}", stroke="#AE365A")
    if class_view:
        text(group, name, BOX_WIDTH / 2, 23, 16.6, text_anchor="middle", font_weight="bold")
    else:
        text(group, f"{instance}：{name}", BOX_WIDTH / 2, 23, 15.5,
             text_anchor="middle", font_weight="bold", text_decoration="underline")

    for index, (field, kind, value) in enumerate(fields):
        baseline = 51 + index * 20
        text(group, f"−  {field} : {kind}" if class_view else f"{field} = {value}",
             10, baseline, 14.4)
    if class_view:
        divider = 42 + 20 * len(fields)
        add(group, "path", d=f"M 0 {divider} H {BOX_WIDTH}", stroke="#AE365A")
        for index, operation in enumerate(operations):
            name, *result = operation.split(" : ")
            signature = name + "()" + (" : " + result[0] if result else "")
            text(group, f"+  {signature}", 10, divider + 22 + index * 20, 14.4)


def connect(a, b, slots, boxes, gutters):
    ar, ac = slots[a]
    br, bc = slots[b]
    ax, ay, ah = boxes[a]
    bx, by, bh = boxes[b]
    acx, bcx = COLUMNS[ac], COLUMNS[bc]

    if ar == br:
        y = max(ay, by) + 32
        start = (ax + BOX_WIDTH if ac < bc else ax, y)
        end = (bx if ac < bc else bx + BOX_WIDTH, y)
        return (start, end), ((start[0] + end[0]) / 2, y - 8), "H"
    if ac == bc:
        start = (acx, ay + ah if ar < br else ay)
        end = (bcx, by if ar < br else by + bh)
        return (start, end), (acx + 9, (start[1] + end[1]) / 2 + 5), "V"

    # Keep the horizontal segment between rows and use separate ports for diagonal links.
    assert abs(ar - br) == 1 and abs(ac - bc) == 1
    direction = 1 if ac < bc else -1
    start = (acx + 76 * direction, ay + ah if ar < br else ay)
    end = (bcx - 76 * direction, by if ar < br else by + bh)
    y = gutters[min(ar, br)]
    return (start, (start[0], y), (end[0], y), end), ((start[0] + end[0]) / 2, y - 8), "H"


def end_count(parent, value, port, neighbor):
    x, y = port
    nx, ny = neighbor
    if y == ny:
        text(parent, value, x + (5 if x < nx else -5), y + 16, 13.7,
             text_anchor="start" if x < nx else "end")
    else:
        text(parent, value, x - 5, y + (16 if y < ny else -5), 13.7, text_anchor="end")


def draw_relations(svg, relations, slots, boxes, gutters, class_view):
    paths = add(svg, "g", id="relationships", fill="none", stroke="#A13C5C", stroke_width=1.2)
    labels = add(svg, "g", id="relationship-labels")
    for a, name, a_count, b_count, b in relations:
        points, (x, y), axis = connect(a, b, slots, boxes, gutters)
        d = "M " + " L ".join(f"{px} {py}" for px, py in points)
        add(paths, "path", d=d)
        if axis == "H":
            text(labels, name, x, y, 14.4, text_anchor="middle")
        else:
            text(labels, name, x, y, 14.4)
        if class_view:
            end_count(labels, a_count, points[0], points[1])
            end_count(labels, b_count, points[-1], points[-2])


def make_diagram(index, domain, class_view):
    name, rows, relations = domain
    slots, boxes, gutters = {}, {}, []
    y = 16
    for row_index, row in enumerate(rows):
        height = max(box_height(key, class_view) for key in row if key)
        for column, key in enumerate(row):
            if key:
                box_size = box_height(key, class_view)
                slots[key] = (row_index, column)
                boxes[key] = (COLUMNS[column] - BOX_WIDTH // 2, y + (height - box_size) // 2, box_size)
        gutters.append(y + height + ROW_GAP // 2)
        y += height + ROW_GAP
    width, height = 934, y - ROW_GAP + 16
    view = "类图" if class_view else "对象图"
    svg = ET.Element(f"{{{NS}}}svg", {
        "width": str(width), "height": str(height), "viewBox": f"0 0 {width} {height}",
        "role": "img", "aria-labelledby": "title description", "font-family": "ReportSans",
    })
    add(svg, "title", id="title").text = f"{name}功能域{view}"
    add(svg, "desc", id="description").text = f"摄影器材租赁系统{name}功能域的 UML {view}。"
    add(svg, "style").text = (
        '@font-face{font-family:"ReportSans";src:url("../../fonts/ReportSans-Regular.otf")} '
        '@font-face{font-family:"ReportSans";src:url("../../fonts/ReportSans-Bold.otf");font-weight:bold} '
        'text{fill:#19232C}'
    )
    draw_relations(svg, relations, slots, boxes, gutters, class_view)
    groups = add(svg, "g", id="classes" if class_view else "objects")
    for key, geometry in boxes.items():
        draw_box(groups, key, geometry, class_view)
    ET.indent(svg)
    filename = f"model-domain-{index:02d}-{'class' if class_view else 'object'}.svg"
    ET.ElementTree(svg).write(SOURCE / filename, encoding="utf-8", xml_declaration=True)


if __name__ == "__main__":
    for index, domain in enumerate(DOMAINS, start=1):
        for class_view in (False, True):
            make_diagram(index, domain, class_view)
