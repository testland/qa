class Signup
  def self.call(email:, password:)
    user = User.create!(email: email, password: password)
    WelcomeEmailJob.perform_async(user.id)
    user
  end
end
