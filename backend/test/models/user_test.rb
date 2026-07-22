require "test_helper"

class UserTest < ActiveSupport::TestCase
  test "downcases and strips email_address" do
    user = User.new(email_address: " DOWNCASED@EXAMPLE.COM ")
    assert_equal("downcased@example.com", user.email_address)
  end

  test "requires a first name" do
    user = User.new(email_address: "person@example.com", password: "password123")

    assert_not user.valid?
    assert user.errors[:first_name].present?
  end

  test "requires a password of at least eight characters" do
    user = User.new(first_name: "Ari", email_address: "ari@example.com", password: "short")

    assert_not user.valid?
    assert user.errors[:password].present?
  end
end
