<template>
	<div class="flex flex-col bg-white rounded w-full py-6 px-4 border-none">
		<button
			type="button"
			class="flex flex-col items-center justify-center gap-2 w-full rounded-xl py-8 bg-[#e2ae52] text-[#2e2e36] active:bg-[#d89c36] drop-shadow-sm"
			@click="scanning = true"
		>
			<FeatherIcon name="camera" class="h-12 w-12" />
			<span class="text-lg font-bold">
				{{ punchedIn ? __("Scan to punch out") : __("Scan to punch in") }}
			</span>
		</button>

		<div class="mt-6">
			<div class="flex flex-row items-baseline justify-between">
				<h3 class="text-base font-semibold text-gray-900">{{ __("Today") }}</h3>
				<router-link :to="{ name: 'MyPunches' }" class="text-sm font-medium text-[#9a6a12]">
					{{ __("Earlier days") }} &rsaquo;
				</router-link>
			</div>
			<p class="text-xs text-gray-500 mt-0.5">{{ __("Tap a punch to fix its time or add a note.") }}</p>
			<MyPunches ref="today" :days="1" :empty-text="__('No punches yet today.')" />
		</div>
	</div>

	<QrScanner :open="scanning" @close="scanning = false" />
</template>

<script setup>
import { createListResource, FeatherIcon } from "frappe-ui"
import { computed, inject, ref, watch, onMounted, onBeforeUnmount } from "vue"

import MyPunches from "@/components/MyPunches.vue"
import QrScanner from "@/components/QrScanner.vue"

const DOCTYPE = "Employee Checkin"

const socket = inject("$socket")
const employee = inject("$employee")
const dayjs = inject("$dayjs")
const scanning = ref(false)
const today = ref(null)

const checkins = createListResource({
	doctype: DOCTYPE,
	fields: ["name", "log_type", "time"],
	filters: { employee: employee.data.name },
	orderBy: "time desc",
	pageLength: 1,
})
checkins.reload()

const punchedIn = computed(() => {
	const last = checkins.data?.[0]
	return last?.log_type === "IN" && dayjs(last.time).isSame(dayjs(), "day")
})

watch(
	() => checkins.data,
	() => today.value?.reload()
)

onMounted(() => {
	socket.emit("doctype_subscribe", DOCTYPE)
	socket.on("list_update", (data) => {
		if (data.doctype == DOCTYPE) checkins.reload()
	})
})

onBeforeUnmount(() => {
	socket.emit("doctype_unsubscribe", DOCTYPE)
	socket.off("list_update")
})
</script>
