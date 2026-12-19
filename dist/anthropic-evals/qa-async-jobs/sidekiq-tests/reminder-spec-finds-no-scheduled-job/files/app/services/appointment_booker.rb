class AppointmentBooker
  REMINDER_LEAD = 24.hours

  def book(patient_id:, starts_at:)
    appointment = Appointment.create!(patient_id: patient_id, starts_at: starts_at)
    remind_at = starts_at - REMINDER_LEAD
    if remind_at > Time.current
      AppointmentReminderJob.perform_at(remind_at, appointment.id)
    else
      AppointmentReminderJob.perform_async(appointment.id)
    end
    appointment
  end
end
