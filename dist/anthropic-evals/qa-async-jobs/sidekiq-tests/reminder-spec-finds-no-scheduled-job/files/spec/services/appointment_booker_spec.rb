require "rails_helper"

RSpec.describe AppointmentBooker do
  it "schedules a reminder 24 hours before the appointment" do
    travel_to Time.zone.parse("2026-12-01 09:00") do
      appointment = described_class.new.book(patient_id: 7, starts_at: 3.days.from_now)

      reminders = Sidekiq::ScheduledSet.new.select { |entry| entry.klass == "AppointmentReminderJob" }
      expect(reminders.size).to eq(1)
      expect(reminders.first.args).to eq([appointment.id])
      expect(reminders.first.at).to be_within(1.second).of(appointment.starts_at - 24.hours)
    end
  end
end
