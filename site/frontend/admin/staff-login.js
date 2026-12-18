import {
  B as resolveComponent,
  J as reactive,
  M as defineComponent,
  T as createElement,
  Y as ref,
  b as message,
  i as useRouter,
  j as createComponent,
  r as useRoute,
  t as useAuth
} from "./assets/index-BCa-hqxj.js";

const demoAccounts = [
  { username: "manager", name: "门店主管 M-01" },
  { username: "operator", name: "器材专员 OP-03" },
  { username: "service", name: "客服专员 CS-02" }
];

export default defineComponent({
  name: "Login",
  setup() {
    const auth = useAuth();
    const router = useRouter();
    const route = useRoute();
    const credentials = reactive({ username: "manager", password: "Demo@123" });
    const loading = ref(false);
    document.documentElement.classList.remove("staff-entry");
    document.title = "员工登录 · 光影租赁";

    async function signIn(event) {
      event.preventDefault();
      if (loading.value) return;
      loading.value = true;
      try {
        await auth.login(credentials.username, credentials.password);
        await router.replace(route.query.redirect || "/dashboard");
      } catch (error) {
        if (error instanceof Error && !("code" in error)) message.error(error.message);
      } finally {
        loading.value = false;
      }
    }

    return () => {
      const Input = resolveComponent("el-input");
      const Button = resolveComponent("el-button");

      return createElement("div", { class: "staff-login" }, [
        createElement("video", {
          class: "staff-video",
          src: "/admin/hero.mp4",
          autoplay: true,
          loop: true,
          muted: true,
          playsinline: true,
          "aria-hidden": "true"
        }),
        createElement("header", { class: "entry-header staff-header staff-appear" }, [
          createElement("a", { class: "entry-logo lumen-brand", href: "/admin/", "aria-label": "LUMEN 门店管理后台" }, [
            createElement("img", { src: "/aperture.svg", width: 40, height: 40, alt: "" }),
            createElement("strong", null, "LUMEN")
          ]),
          createElement("a", { class: "entry-link entry-link--back", href: "/admin/" }, [
            createElement("svg", {
              viewBox: "0 0 20 20",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "1.45",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "aria-hidden": "true"
            }, [createElement("path", { d: "M15 10H5m4-4-4 4 4 4" })]),
            "返回首页"
          ])
        ]),
        createElement("main", { class: "staff-main" }, [
          createElement("section", { class: "staff-panel", "aria-labelledby": "staff-title" }, [
            createElement("h1", { class: "staff-title staff-appear", id: "staff-title" }, "员工登录"),
            createElement("form", { class: "staff-form staff-appear", onSubmit: signIn }, [
              createComponent(Input, {
                modelValue: credentials.username,
                "onUpdate:modelValue": value => { credentials.username = value; },
                "aria-label": "账号",
                placeholder: "账号",
                autocomplete: "username",
                "prefix-icon": "User"
              }),
              createComponent(Input, {
                modelValue: credentials.password,
                "onUpdate:modelValue": value => { credentials.password = value; },
                "aria-label": "密码",
                placeholder: "密码",
                autocomplete: "current-password",
                "prefix-icon": "Lock",
                type: "password",
                "show-password": true
              }),
              createComponent(Button, {
                class: "staff-submit",
                nativeType: "submit",
                loading: loading.value
              }, { default: () => "登录" })
            ]),
            createElement("div", { class: "staff-demo staff-appear", role: "group", "aria-label": "快捷选用账号" }, [
              ...demoAccounts.map(account => createElement("button", {
                class: "staff-account",
                key: account.username,
                type: "button",
                "aria-pressed": credentials.username === account.username,
                onClick: () => { credentials.username = account.username; }
              }, [
                createElement("strong", null, account.name.split(" ")[0]),
                createElement("span", null, `${account.username} · ${account.name.split(" ")[1]}`)
              ]))
            ])
          ])
        ])
      ]);
    };
  }
});
