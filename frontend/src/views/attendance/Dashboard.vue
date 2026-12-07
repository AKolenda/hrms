<template>
	<BaseLayout :pageTitle="__('Attendance')">
		<template #body>
			<div class="flex flex-col mt-7 mb-7 p-4 gap-4">
				<HoursCalendar />
				<router-link :to="{ name: 'MyPunches' }" class="text-sm font-medium text-[#9a6a12] text-center py-2">
					{{ __("Missed a punch? Add it here") }} &rsaquo;
				</router-link>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import BaseLayout from "@/components/BaseLayout.vue"
import HoursCalendar from "@/components/HoursCalendar.vue"
</script>
