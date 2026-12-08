<template>
	<div class="flex flex-col gap-4">
		<div class="flex flex-col bg-white rounded-lg py-5 px-3">
			<div class="flex flex-row justify-between items-center px-1">
				<button type="button" class="p-2" :aria-label="__('Previous month')" @click="shift(-1)">
					<FeatherIcon name="chevron-left" class="h-5 w-5 text-gray-700" />
				</button>
				<span class="text-lg text-gray-900 font-bold">{{ month.format("MMMM YYYY") }}</span>
				<button type="button" class="p-2" :aria-label="__('Next month')" @click="shift(1)">
					<FeatherIcon name="chevron-right" class="h-5 w-5 text-gray-700" />
				</button>
			</div>

			<div class="grid grid-cols-4 gap-2 mt-3 mb-4 px-1">
				<div class="col-span-4 rounded-lg bg-[#2e2e36] text-white px-3 py-2.5 flex flex-row items-baseline justify-between">
					<span class="text-sm text-gray-300">{{ __("Hours this month") }}</span>
					<span class="text-2xl font-bold">{{ fmt(hours.data?.total) }}</span>
				</div>
				<div class="col-span-2 rounded-lg bg-gray-100 px-3 py-2">
					<div class="text-xs text-gray-500">{{ __("Regular") }}</div>
					<div class="text-base font-semibold text-gray-900">{{ fmt(hours.data?.regular) }}</div>
				</div>
				<div class="col-span-2 rounded-lg bg-gray-100 px-3 py-2">
					<div class="text-xs text-gray-500">{{ __("Approved overtime") }}</div>
					<div class="text-base font-semibold text-gray-900">{{ fmt(hours.data?.overtime) }}</div>
				</div>
				<div v-if="hours.data?.pending_overtime" class="col-span-4 rounded-lg bg-[#fdf6e7] border border-[#ecd59b] px-3 py-2 text-sm text-[#5c4205]">
					{{ __("{0} h of overtime waiting for Mark", [fmt(hours.data.pending_overtime)]) }}
				</div>
			</div>

			<div class="grid grid-cols-8 gap-y-1 text-center">
				<div v-for="d in weekdays" :key="d" class="text-xs font-medium text-gray-500 pb-1">{{ d }}</div>
				<div class="text-xs font-semibold text-gray-700 pb-1">{{ __("Week") }}</div>

				<template v-for="(week, w) in weeks" :key="w">
					<button
						v-for="cell in week"
						:key="cell.key"
						type="button"
						:disabled="!cell.date"
						class="flex flex-col items-center justify-center h-12 mx-0.5 rounded-lg"
						:class="cellClass(cell)"
						@click="cell.date && (selected = cell.date)"
					>
						<template v-if="cell.date">
							<span class="text-xs leading-4">{{ cell.day }}</span>
							<span v-if="cell.hours" class="text-[11px] font-semibold leading-4">{{ fmt(cell.hours.total) }}</span>
							<span v-if="cell.hours?.pending_overtime" class="h-1 w-1 rounded-full bg-orange-500 mt-0.5"></span>
						</template>
					</button>
					<div class="flex items-center justify-center h-12 text-xs font-bold text-gray-900">
						{{ weekTotal(week) ? fmt(weekTotal(week)) : "" }}
					</div>
				</template>
			</div>
		</div>

		<div class="flex flex-col bg-white rounded-lg px-4 pt-4 pb-2">
			<div class="flex flex-row items-baseline justify-between">
				<span class="text-base font-semibold text-gray-900">{{ dayjs(selected).format("dddd D MMMM") }}</span>
				<span v-if="selectedHours" class="text-sm font-semibold text-gray-700">{{ fmt(selectedHours.total) }} h</span>
			</div>
			<p class="text-xs text-gray-500 mt-0.5">{{ __("Tap a punch to fix its time or add a note.") }}</p>
			<MyPunches ref="dayList" :day="selected" :empty-text="__('No punches this day.')" />
		</div>
	</div>
</template>

<script setup>
import { FeatherIcon, createResource } from "frappe-ui"
import { computed, inject, ref } from "vue"

import MyPunches from "@/components/MyPunches.vue"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const month = ref(dayjs().startOf("month"))
const selected = ref(dayjs().format("YYYY-MM-DD"))
const weekdays = ["S", "M", "T", "W", "T", "F", "S"]

const hours = createResource({
	url: "novapro_timeclock.api.my_hours",
	params: { month: month.value.format("YYYY-MM-DD") },
	auto: true,
})

function shift(n) {
	month.value = month.value.add(n, "month")
	hours.fetch({ month: month.value.format("YYYY-MM-DD") })
	selected.value = month.value.isSame(dayjs(), "month")
		? dayjs().format("YYYY-MM-DD")
		: month.value.format("YYYY-MM-DD")
}

const weeks = computed(() => {
	const days = hours.data?.days || {}
	const cells = []
	const lead = month.value.day()
	for (let i = 0; i < lead; i++) cells.push({ key: `lead-${i}` })
	const count = month.value.daysInMonth()
	for (let d = 1; d <= count; d++) {
		const date = month.value.date(d).format("YYYY-MM-DD")
		cells.push({ key: date, date, day: d, hours: days[date] })
	}
	while (cells.length % 7) cells.push({ key: `tail-${cells.length}` })
	const out = []
	for (let i = 0; i < cells.length; i += 7) out.push(cells.slice(i, i + 7))
	return out
})

const selectedHours = computed(() => hours.data?.days?.[selected.value])

const dayList = ref(null)
defineExpose({
	refresh() {
		hours.reload()
		dayList.value?.reload()
	},
})

function weekTotal(week) {
	return week.reduce((sum, c) => sum + (c.hours?.total || 0), 0)
}

function fmt(n) {
	if (!n) return "0"
	return Number(n).toFixed(2).replace(/\.?0+$/, "")
}

function cellClass(cell) {
	if (!cell.date) return ""
	const isSelected = cell.date === selected.value
	const isToday = cell.date === dayjs().format("YYYY-MM-DD")
	return [
		isSelected
			? "bg-[#2e2e36] text-white"
			: cell.hours?.total
				? "bg-[#fdf6e7] text-[#5c4205]"
				: "text-gray-700",
		isToday && !isSelected ? "ring-2 ring-[#e2ae52]" : "",
	]
}
</script>
