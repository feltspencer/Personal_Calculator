# v1.29 verification

- Existing JavaScript math regression: **201/201 passed**.
- Existing symbolic computation regression: **6/6 passed**.
- Chromium inline-source mobile browser: **9/9 passed** at 390 × 844 CSS pixels. Verified all four function sections and 17 buttons visible together, no category switching tabs, an SVG X close control, a stationary keypad, opening/closing, MathML, unit conversion, and expression transfer.
- Mathematical engines were not edited. No new numerical algorithm is introduced.
- The browser test uses the embedded-source workaround: it cannot certify HTTP loading, service-worker behavior, external libraries or Safari touch rendering. GitHub Actions can perform a true HTTP test.
- Manual iPhone Safari review is still required.
