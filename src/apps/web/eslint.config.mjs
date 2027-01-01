import shared from "../../../eslint.shared.js"
import withNuxt from "./.nuxt/eslint.config.mjs"

export default withNuxt(
  shared,
  {
    // Stylistic does not format <template> blocks, so Vue layout rules live here
    files: ["**/*.vue"],
    rules: {
      "vue/html-indent": ["error", 2],
      "vue/html-quotes": ["error", "double"],
      "vue/max-attributes-per-line": ["error", { singleline: 3, multiline: 1 }],
      "vue/html-closing-bracket-newline": "error",
      "vue/html-closing-bracket-spacing": "error",
      "vue/html-self-closing": "error",
      "vue/multiline-html-element-content-newline": "error",
      "vue/no-multi-spaces": "error",
      "vue/no-spaces-around-equal-signs-in-attribute": "error",
      "vue/mustache-interpolation-spacing": "error",
      "vue/object-curly-spacing": ["error", "always"],
      "vue/space-infix-ops": "error",
      "vue/comma-spacing": "error",
      "vue/key-spacing": "error",
      "vue/arrow-spacing": "error",
    },
  },
  {
    name: "checklog/vue-correctness",
    files: ["**/*.vue"],
    rules: {
      "vue/no-setup-props-reactivity-loss": "error",
      "vue/no-ref-object-reactivity-loss": "error",
      "vue/prefer-use-template-ref": "error",
      "vue/no-useless-v-bind": "error",
      "vue/no-useless-mustaches": "error",
      "vue/no-restricted-static-attribute": ["error", {
        key: "tabindex",
        value: "/^[1-9]/",
        message: "Positive tabindex values break the page's tab order.",
      }],
      // Warnings, so unfinished code still lints
      "vue/no-unused-properties": "warn",
      "vue/no-unused-emit-declarations": "warn",
      "vue/no-unused-refs": "warn",
    },
  },
)
