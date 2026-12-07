<template>
	<ion-page>
		<ion-content :fullscreen="true">
			<div class="flex flex-col h-full w-full">
				<div class="w-full h-full bg-white sm:w-96 flex flex-col">
					<header class="flex flex-row bg-white shadow-sm py-4 px-3 items-center sticky top-0 z-[1000]">
						<Button variant="ghost" class="!ps-0 hover:bg-white" @click="router.back()">
							<FeatherIcon name="chevron-left" class="h-5 w-5" />
						</Button>
						<h2 class="text-xl font-semibold text-gray-900">{{ __("My Punches") }}</h2>
					</header>

					<div class="grow overflow-y-auto">
						<div class="px-4 pt-2">
							<p class="text-sm text-gray-600 pt-2">
								{{ __("Tap a punch to fix its time or add a note. Time changes go to Mark to approve.") }}
							</p>
							<MyPunches ref="list" :days="14" grouped :empty-text="__('No punches in the last two weeks.')" />
						</div>

						<form class="flex flex-col gap-4 p-4 mt-4 border-t" @submit.prevent="submit">
							<h3 class="text-base font-semibold text-gray-900">{{ __("Missed a punch?") }}</h3>
							<p class="-mt-2 text-sm text-gray-600">
								{{ __("Forgot to punch in or out? Add the time here and Mark will approve it.") }}
							</p>
							<label class="flex flex-col gap-1.5 text-sm text-gray-700">
								{{ __("Day") }}
								<input v-model="form.date" type="date" required :class="inputClass" />
							</label>
							<label class="flex flex-col gap-1.5 text-sm text-gray-700">
								{{ __("Which punch") }}
								<select v-model="form.log_type" :class="inputClass">
									<option value="IN">{{ __("Punch in") }}</option>
									<option value="OUT">{{ __("Punch out") }}</option>
								</select>
							</label>
							<label class="flex flex-col gap-1.5 text-sm text-gray-700">
								{{ __("Correct time") }}
								<input v-model="form.time" type="time" required :class="inputClass" />
							</label>
							<label class="flex flex-col gap-1.5 text-sm text-gray-700">
								{{ __("Reason") }}
								<textarea v-model="form.reason" rows="3" required :class="inputClass"></textarea>
							</label>
							<ErrorMessage :message="error" />
							<Button
								class="w-full rounded py-5 text-base !bg-[#e2ae52] !text-[#2e2e36] hover:!bg-[#d89c36] font-semibold"
								variant="solid"
								:loading="requests.insert.loading"
								@click="submit"
							>
								{{ __("Send to Mark") }}
							</Button>
						</form>

						<div class="px-4 pb-6">
							<h3 class="text-base font-semibold text-gray-900 mb-2">{{ __("My requests") }}</h3>
							<div v-if="!requests.data?.length" class="text-sm text-gray-500">{{ __("No requests yet.") }}</div>
							<div
								v-for="r in requests.data"
								:key="r.name"
								class="flex flex-row justify-between items-center py-3 border-b text-sm"
							>
								<div class="flex flex-col">
									<span class="font-medium text-gray-900">
										{{ r.request_type === "Overtime" ? __("Overtime") : r.log_type === "IN" ? __("Punch in") : __("Punch out") }}
										&middot; {{ dayjs(r.requested_time).format("h:mm a") }}
									</span>
									<span class="text-gray-500">{{ dayjs(r.date).format("ddd D MMM") }}</span>
								</div>
								<Badge :label="__(r.status)" :theme="themes[r.status]" />
							</div>
						</div>
					</div>
				</div>
			</div>
		</ion-content>
	</ion-page>
</template>

<script setup>
import { IonPage, IonContent } from "@ionic/vue"
import { useRouter } from "vue-router"
import { Badge, Button, ErrorMessage, FeatherIcon, createListResource, toast } from "frappe-ui"
import { inject, reactive, ref } from "vue"
import MyPunches from "@/components/MyPunches.vue"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const employee = inject("$employee")
const router = useRouter()

const inputClass = "rounded border border-gray-300 p-2 text-base bg-white"
const themes = { Pending: "orange", Approved: "green", Rejected: "red" }
const error = ref("")
const list = ref(null)
const form = reactive({ date: dayjs().format("YYYY-MM-DD"), log_type: "OUT", time: "", reason: "" })

const requests = createListResource({
	doctype: "Time Change Request",
	fields: ["name", "date", "request_type", "log_type", "requested_time", "status"],
	filters: { employee: employee.data.name },
	orderBy: "creation desc",
	pageLength: 20,
	auto: true,
})

function submit() {
	error.value = ""
	if (!form.date || !form.time || !form.reason.trim()) {
		error.value = __("Fill in the day, the correct time and a reason.")
		return
	}
	requests.insert.submit(
		{
			employee: employee.data.name,
			date: form.date,
			request_type: "Time Correction",
			log_type: form.log_type,
			requested_time: `${form.date} ${form.time}:00`,
			reason: form.reason.trim(),
		},
		{
			onSuccess() {
				form.time = ""
				form.reason = ""
				requests.reload()
				list.value?.reload()
				toast({
					title: __("Sent"),
					text: __("Mark will review your request."),
					icon: "check-circle",
					position: "bottom-center",
					iconClasses: "text-green-500",
				})
			},
			onError(e) {
				error.value = e.messages?.join("\n") || __("Couldn't send the request.")
			},
		}
	)
}
</script>
