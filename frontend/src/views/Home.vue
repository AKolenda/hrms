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
import { onMounted, ref } from "vue"
import { onIonViewWillEnter } from "@ionic/vue"

import CheckInPanel from "@/components/CheckInPanel.vue"
import BaseLayout from "@/components/BaseLayout.vue"

const panel = ref(null)

// The panel loads during setup. IonPage can fire the initial entry before this view mounts.
let mounted = false
onMounted(() => {
	mounted = true
})
onIonViewWillEnter(() => {
	if (mounted) panel.value?.refresh()
})
</script>
