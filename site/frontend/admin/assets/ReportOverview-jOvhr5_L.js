import {
  B as component, I as onMounted, M as defineComponent, Y as ref,
  j as h, n as api, w as computed, _ as label
} from "./index-BCa-hqxj.js";
import { t as useRange } from "./useRange-BIS-eHFi.js";
import { t as ReportShell } from "./ReportShell-BW6D7PId.js";

export default defineComponent({
  name: "ReportOverview",
  setup() {
    const { range, from, to } = useRange(30);
    const report = ref(null);
    const loading = ref(false);

    async function query() {
      if (loading.value || !range.value?.[0] || !range.value[1]) return;
      loading.value = true;
      try {
        report.value = await api.report.overview(from(), to());
      } finally {
        loading.value = false;
      }
    }

    const daily = computed(() => ({
      color: ["#2356dc", "#127f83"], tooltip: { trigger: "axis" }, legend: { top: 0, type: "scroll" },
      grid: { left: 40, right: 50, top: 54, bottom: 30 },
      xAxis: { type: "category", data: (report.value?.daily ?? []).map(row => row.date.slice(5)) },
      yAxis: [{ type: "value", name: "单" }, { type: "value", name: "元" }],
      series: [
        { name: "已确认订单", type: "bar", barWidth: 10, data: (report.value?.daily ?? []).map(row => Number(row.orders)) },
        { name: "租金与配送收入", type: "line", yAxisIndex: 1, smooth: true, data: (report.value?.daily ?? []).map(row => Number(row.income)) }
      ]
    }));
    const funds = computed(() => {
      const entries = report.value?.fundByType ?? [];
      return {
        tooltip: {}, grid: { left: 90, right: 30, top: 20, bottom: 20 }, xAxis: { type: "value" },
        yAxis: { type: "category", data: entries.map(entry => label(entry.fundType)) },
        series: [{ type: "bar", barWidth: 14, data: entries.map(entry => ({
          value: Number(entry.amount), itemStyle: { color: Number(entry.amount) < 0 ? "#be3647" : "#2356dc" }
        })) }]
      };
    });

    function chart(title, option) {
      return h("div", { class: "page-card" }, [
        h(component("crs-section"), { title }, () => h(component("crs-chart"), { option }))
      ]);
    }

    onMounted(query);
    return () => h(ReportShell, {
      range: range.value, "onUpdate:range": value => { range.value = value; }, onQuery: query,
      loading: loading.value, title: "经营总览", subtitle: "按订单确认时间和资金入账时间统计"
    }, () => [
      h("div", { class: "grid gap-3 mb-4", style: { gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" } },
        (report.value?.kpis ?? []).map(item => h(component("crs-kpi-card"), {
          key: item.key, label: item.label, value: item.value, unit: item.unit
        }))
      ),
      h("div", { class: "console-overview-report-grid" }, [
        chart("日趋势", daily.value), chart("资金类别", funds.value)
      ])
    ]);
  }
});
