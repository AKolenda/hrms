<template>
	<BaseLayout :pageTitle="__('Attendance')">
		<template #body>
			<div class="flex flex-col mt-7 mb-7 p-4 gap-7">
				<AttendanceCalendar />
				<div class="flex flex-col gap-1">
					<div class="flex flex-row items-baseline justify-between">
						<div class="text-lg text-gray-800 font-bold">{{ __("My Punches") }}</div>
						<router-link :to="{ name: 'MyPunches' }" class="text-sm font-medium text-[#9a6a12]">
							{{ __("Missed a punch?") }} &rsaquo;
						</router-link>
					</div>
					<div class="bg-white rounded-lg px-4 pb-2">
						<MyPunches :days="14" grouped :empty-text="__('No punches in the last two weeks.')" />
					</div>
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import BaseLayout from "@/components/BaseLayout.vue"
import AttendanceCalendar from "@/components/AttendanceCalendar.vue"
import MyPunches from "@/components/MyPunches.vue"
</script>
