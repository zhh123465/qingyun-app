<script setup lang="ts">
import { onHide, onLaunch, onShow } from "@dcloudio/uni-app";

onLaunch(() => {
  console.log("Qingyun App Launch");
});

onShow(() => {
  console.log("Qingyun App Show");
});

onHide(() => {
  console.log("Qingyun App Hide");
});
</script>

<style>
page {
  min-height: 100%;
  background: #f7f7fb;
  color: #151820;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

view,
text,
button,
input,
textarea {
  box-sizing: border-box;
}

button {
  padding: 0;
  margin: 0;
  border: 0 !important;
  border-radius: 0;
  outline: 0 !important;
  line-height: 1;
  background: transparent !important;
  box-shadow: none !important;
}

uni-button {
  padding: 0;
  margin: 0;
  border: 0 !important;
  outline: 0 !important;
  line-height: 1;
  background: transparent !important;
  box-shadow: none !important;
}

button:after,
button::after,
uni-button:after,
uni-button::after {
  border: 0 !important;
}

.uni-button:after,
.uni-button::after {
  border: 0 !important;
}

image {
  display: block;
}
</style>
