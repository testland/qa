require "spec_helper"
ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rspec/rails"
require "sidekiq/testing"

RSpec.configure do |config|
  config.use_transactional_fixtures = true
  config.order = :random
  config.before(:each) do
    Sidekiq::Worker.clear_all
    ActionMailer::Base.deliveries.clear
  end
end
