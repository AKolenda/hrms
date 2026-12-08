<template>
	<BaseLayout>
		<template #body>
			<div class="flex flex-col items-center my-7 p-4 gap-7">
				<CheckInPanel ref="panel" />
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { ref } from "vue"
import { onIonViewWillEnter } from "@ionic/vue"

import CheckInPanel from "@/components/CheckInPanel.vue"
import BaseLayout from "@/components/BaseLayout.vue"

const panel = ref(null)
// Ionic keeps this page alive while other pages are open, so refresh it each time it's shown again.
onIonViewWillEnter(() => panel.value?.refresh())
</script>
