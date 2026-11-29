import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import { useAuthStore } from './stores/auth'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
const auth = useAuthStore(pinia)

async function bootstrap() {
  await auth.initAuth()
  app.use(router)
  await router.isReady()
  app.mount('#app')
}

void bootstrap()
