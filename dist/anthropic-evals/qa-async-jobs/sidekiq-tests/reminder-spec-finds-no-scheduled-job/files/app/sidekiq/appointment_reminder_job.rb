class AppointmentReminderJob
  include Sidekiq::Job
  sidekiq_options queue: :reminders, retry: 5

  def perform(appointment_id)
    appointment = Appointment.find_by(id: appointment_id)
    return if appointment.nil? || appointment.cancelled?

    ReminderMailer.with(appointment: appointment).upcoming.deliver_now
  end
end
