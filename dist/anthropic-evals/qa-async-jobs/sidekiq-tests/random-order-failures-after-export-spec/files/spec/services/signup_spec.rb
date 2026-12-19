require "rails_helper"

RSpec.describe Signup do
  it "enqueues the welcome email" do
    expect { described_class.call(email: "new@example.test", password: "pw-123456") }
      .to change(WelcomeEmailJob.jobs, :size).by(1)
  end
end
