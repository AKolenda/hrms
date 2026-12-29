<template>
	<BaseLayout :pageTitle="__('Attendance')">
		<template #body>
			<div class="flex flex-col mt-7 mb-7 p-4 gap-4">
				<HoursCalendar ref="calendar" />
				<router-link :to="{ name: 'MyPunches' }" class="text-sm font-medium text-[#9a6a12] text-center py-2">
					{{ __("Missed a punch? Add it here") }} &rsaquo;
				</router-link>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { onMounted, ref } from "vue"
import { onIonViewWillEnter } from "@ionic/vue"
import BaseLayout from "@/components/BaseLayout.vue"
import HoursCalendar from "@/components/HoursCalendar.vue"

const calendar = ref(null)

// The calendar loads during setup. IonPage can fire the initial entry before this view mounts.
let mounted = false
onMounted(() => {
	mounted = true
})
onIonViewWillEnter(() => {
	if (mounted) calendar.value?.refresh()
})
</script>
