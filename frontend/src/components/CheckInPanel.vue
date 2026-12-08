<template>
	<div class="flex flex-col bg-white rounded w-full py-6 px-4 border-none">
		<div
			class="flex flex-row items-center gap-3 rounded-lg px-3 py-3 mb-4"
			:class="punchedIn ? 'bg-green-50 text-green-900' : 'bg-gray-100 text-gray-700'"
		>
			<div class="flex flex-col">
				<span class="text-base font-bold">
					{{ punchedIn ? __("You're punched in") : __("You're not punched in") }}
				</span>
				<span class="text-sm">
					<template v-if="punchedIn">{{ __("Since {0}", [dayjs(checkins.data[0].time).format("h:mm a")]) }}</template>
					<template v-else-if="lastToday">{{ __("Punched out at {0}", [dayjs(lastToday.time).format("h:mm a")]) }}</template>
					<template v-else>{{ __("No punches yet today") }}</template>
				</span>
			</div>
		</div>
		<div class="text-sm font-semibold text-gray-700 mb-2">
			{{ punchedIn ? __("Punch out with") : __("Punch in with") }}
		</div>
		<div class="grid grid-cols-2 gap-3">
			<button
				type="button"
				class="flex flex-col items-center justify-center gap-2 rounded-xl py-7 bg-[#e2ae52] text-[#2e2e36] active:bg-[#d89c36] drop-shadow-sm"
				@click="scanning = true"
			>
				<FeatherIcon name="camera" class="h-10 w-10" />
				<span class="text-base font-bold">{{ __("Scan QR") }}</span>
			</button>
			<button
				type="button"
				class="flex flex-col items-center justify-center gap-2 rounded-xl py-7 bg-[#2e2e36] text-white active:bg-black drop-shadow-sm disabled:opacity-60"
				:disabled="locating || checkins.insert.loading"
				@click="punchByLocation"
			>
				<FeatherIcon :name="locating || checkins.insert.loading ? 'loader' : 'map-pin'" class="h-10 w-10" :class="{ 'animate-spin': locating || checkins.insert.loading }" />
				<span class="text-base font-bold">{{ locating ? __("Locating...") : __("Use location") }}</span>
			</button>
		</div>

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
import { createListResource, FeatherIcon, toast } from "frappe-ui"
import { computed, inject, ref, watch, onMounted, onBeforeUnmount } from "vue"

import MyPunches from "@/components/MyPunches.vue"
import QrScanner from "@/components/QrScanner.vue"

const DOCTYPE = "Employee Checkin"

const socket = inject("$socket")
const employee = inject("$employee")
const dayjs = inject("$dayjs")
const scanning = ref(false)
const locating = ref(false)
const __ = inject("$translate")
const today = ref(null)

const checkins = createListResource({
	doctype: DOCTYPE,
	fields: ["name", "log_type", "time"],
	filters: { employee: employee.data.name },
	orderBy: "time desc",
	pageLength: 1,
})
checkins.reload()

const lastToday = computed(() => {
	const last = checkins.data?.[0]
	return last && dayjs(last.time).isSame(dayjs(), "day") ? last : null
})

const punchedIn = computed(() => {
	const last = checkins.data?.[0]
	return last?.log_type === "IN" && dayjs(last.time).isSame(dayjs(), "day")
})

function notice(title, text, ok) {
	toast({
		title,
		text,
		icon: ok ? "check-circle" : "alert-circle",
		position: "bottom-center",
		iconClasses: ok ? "text-green-500" : "text-red-500",
	})
}

function punchByLocation() {
	if (!navigator.geolocation) {
		notice(__("No location"), __("This browser can't share your location. Use Scan QR instead."))
		return
	}
	locating.value = true
	navigator.geolocation.getCurrentPosition(
		(pos) => {
			locating.value = false
			const logType = punchedIn.value ? "OUT" : "IN"
			checkins.insert.submit(
				{
					employee: employee.data.name,
					log_type: logType,
					time: dayjs().format("YYYY-MM-DD HH:mm:ss"),
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
				},
				{
					onSuccess() {
						notice(
							__("Done"),
							logType === "IN" ? __("You're punched in.") : __("You're punched out."),
							true
						)
					},
					onError(e) {
						notice(__("Not punched"), e.messages?.join("\n") || __("The punch didn't go through."))
					},
				}
			)
		},
		() => {
			locating.value = false
			notice(__("No location"), __("Couldn't get your location. Allow location for this site, or use Scan QR."))
		},
		{ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
	)
}

watch(
	() => checkins.data,
	() => today.value?.reload()
)

function refresh() {
	checkins.reload()
	today.value?.reload()
}

// Coming back to the app (e.g. from a punch page or another app) shows the latest punches.
function onVisible() {
	if (document.visibilityState === "visible") refresh()
}

defineExpose({ refresh })

onMounted(() => {
	document.addEventListener("visibilitychange", onVisible)
	socket.emit("doctype_subscribe", DOCTYPE)
	socket.on("list_update", (data) => {
		if (data.doctype == DOCTYPE) checkins.reload()
	})
})

onBeforeUnmount(() => {
	document.removeEventListener("visibilitychange", onVisible)
	socket.emit("doctype_unsubscribe", DOCTYPE)
	socket.off("list_update")
})
</script>
