<template>
	<div class="flex flex-col">
		<div v-if="punches.loading && !punches.data" class="text-sm text-gray-500 py-2">{{ __("Loading...") }}</div>
		<div v-else-if="!punches.data?.length" class="text-sm text-gray-500 py-2">{{ emptyText }}</div>

		<template v-for="group in groups" :key="group.day">
			<div v-if="grouped" class="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-4 pb-1">
				{{ group.label }}
			</div>
			<button
				v-for="p in group.punches"
				:key="p.name"
				type="button"
				class="flex flex-row items-start gap-3 py-3 border-b last:border-b-0 text-start w-full"
				@click="openEditor(p)"
			>
				<span
					class="mt-0.5 rounded px-1.5 py-0.5 text-xs font-semibold"
					:class="p.log_type === 'IN' ? 'bg-[#2e2e36] text-white' : 'bg-gray-200 text-gray-800'"
				>
					{{ p.log_type === "IN" ? __("In") : __("Out") }}
				</span>
				<span class="flex flex-col grow min-w-0">
					<span class="text-base font-semibold text-gray-900">{{ dayjs(p.time).format("h:mm a") }}</span>
					<span v-if="p.daily_note" class="text-sm text-gray-700 whitespace-pre-line break-words">{{ p.daily_note }}</span>
					<span v-else class="text-sm text-gray-400">{{ __("Add a note") }}</span>
					<span v-if="p.change?.status === 'Pending'" class="text-xs text-orange-700 mt-1">
						{{ __("Change to {0} waiting for Mark", [dayjs(p.change.requested_time).format("h:mm a")]) }}
					</span>
					<span v-else-if="p.change?.status === 'Rejected'" class="text-xs text-red-700 mt-1">
						{{ __("Change to {0} was rejected", [dayjs(p.change.requested_time).format("h:mm a")]) }}
					</span>
				</span>
				<span class="flex flex-row items-center gap-1 text-sm font-medium text-[#9a6a12] shrink-0 mt-0.5">
					<FeatherIcon name="edit-2" class="h-4 w-4" />
					{{ __("Edit") }}
				</span>
			</button>
		</template>
	</div>

	<ion-modal :is-open="!!editing" :initial-breakpoint="1" :breakpoints="[0, 1]" @didDismiss="editing = null">
		<form v-if="editing" class="flex flex-col gap-4 p-4 pb-8" @submit.prevent="save">
			<div class="flex flex-col gap-0.5">
				<div class="text-lg font-bold text-gray-900">
					{{ editing.log_type === "IN" ? __("Punch in") : __("Punch out") }}
				</div>
				<div class="text-sm text-gray-500">{{ dayjs(editing.time).format("dddd D MMMM") }}</div>
			</div>

			<label class="flex flex-col gap-1.5 text-sm text-gray-700">
				{{ __("Time") }}
				<input v-model="form.time" type="time" required :class="inputClass" />
			</label>
			<p v-if="timeChanged" class="-mt-2 text-xs text-gray-500">
				{{ __("Changing the time sends it to Mark to approve. Your hours use the new time once it's approved.") }}
			</p>
			<label v-if="timeChanged" class="flex flex-col gap-1.5 text-sm text-gray-700">
				{{ __("Why should it change?") }}
				<textarea v-model="form.reason" rows="2" :class="inputClass"></textarea>
			</label>

			<label class="flex flex-col gap-1.5 text-sm text-gray-700">
				{{ editing.log_type === "OUT" ? __("What did you work on? (optional)") : __("Note (optional)") }}
				<textarea v-model="form.note" rows="3" :class="inputClass"></textarea>
			</label>

			<ErrorMessage :message="error" />
			<Button
				variant="solid"
				class="w-full py-5 text-base !bg-[#e2ae52] !text-[#2e2e36] hover:!bg-[#d89c36] font-semibold"
				:loading="update.loading"
				@click="save"
			>
				{{ timeChanged ? __("Save and send to Mark") : __("Save") }}
			</Button>
		</form>
	</ion-modal>
</template>

<script setup>
import { IonModal } from "@ionic/vue"
import { Button, ErrorMessage, FeatherIcon, createResource, toast } from "frappe-ui"
import { computed, inject, reactive, ref, watch } from "vue"

const props = defineProps({
	days: { type: Number, default: 1 },
	day: { type: String, default: "" },
	grouped: { type: Boolean, default: false },
	emptyText: { type: String, default: "" },
})

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const inputClass = "rounded border border-gray-300 p-2 text-base bg-white"
const editing = ref(null)
const error = ref("")
const form = reactive({ time: "", note: "", reason: "" })

const punches = createResource({
	url: "novapro_timeclock.api.my_punches",
	params: props.day ? { day: props.day } : { days: props.days },
	auto: true,
})

watch(
	() => props.day,
	(day) => day && punches.fetch({ day })
)

const groups = computed(() => {
	const out = []
	for (const p of punches.data || []) {
		const day = dayjs(p.time).format("YYYY-MM-DD")
		let group = out[out.length - 1]
		if (!group || group.day !== day) {
			const d = dayjs(day)
			const label = d.isSame(dayjs(), "day")
				? __("Today")
				: d.isSame(dayjs().subtract(1, "day"), "day")
					? __("Yesterday")
					: d.format("dddd D MMM")
			group = { day, label, punches: [] }
			out.push(group)
		}
		group.punches.push(p)
	}
	return out
})

const timeChanged = computed(() => editing.value && form.time !== dayjs(editing.value.time).format("HH:mm"))

function openEditor(p) {
	error.value = ""
	form.time = dayjs(p.time).format("HH:mm")
	form.note = p.daily_note || ""
	form.reason = ""
	editing.value = p
}

const update = createResource({ url: "novapro_timeclock.api.update_punch" })

function save() {
	error.value = ""
	const p = editing.value
	if (!form.time) {
		error.value = __("Pick a time.")
		return
	}
	if (timeChanged.value && !form.reason.trim()) {
		error.value = __("Say why the time should change, so Mark can approve it.")
		return
	}
	update.submit(
		{
			checkin: p.name,
			note: form.note,
			new_time: timeChanged.value ? `${dayjs(p.time).format("YYYY-MM-DD")} ${form.time}:00` : null,
			reason: form.reason,
		},
		{
			onSuccess(res) {
				editing.value = null
				punches.reload()
				toast({
					title: __("Saved"),
					text: res?.request ? __("Mark will review the new time.") : __("Your note is saved."),
					icon: "check-circle",
					position: "bottom-center",
					iconClasses: "text-green-500",
				})
			},
			onError(e) {
				error.value = e.messages?.join("\n") || __("Couldn't save.")
			},
		}
	)
}

defineExpose({ reload: () => punches.reload() })
</script>
