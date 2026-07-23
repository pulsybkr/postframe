require "test_helper"

class AuthenticationTest < ActionDispatch::IntegrationTest
  test "registers a user and starts a session" do
    assert_difference([ "User.count", "Session.count" ], 1) do
      post api_v1_registration_url, params: {
        user: {
          first_name: "Camille",
          email_address: " Camille@example.com ",
          password: "motdepasse123"
        }
      }, as: :json
    end

    assert_response :created
    assert_equal "Camille", response.parsed_body.dig("user", "first_name")
    assert_equal "camille@example.com", response.parsed_body.dig("user", "email")
    assert cookies[:postframe_session].present?

    get api_v1_session_url, as: :json

    assert_response :success
    assert_equal "camille@example.com", response.parsed_body.dig("user", "email")
  end

  test "returns field errors for an invalid registration" do
    assert_no_difference([ "User.count", "Session.count" ]) do
      post api_v1_registration_url, params: {
        user: { first_name: "", email_address: "invalid", password: "court" }
      }, as: :json
    end

    assert_response :unprocessable_entity
    assert_equal "validation_failed", response.parsed_body.dig("error", "code")
    assert response.parsed_body.dig("error", "fields", "first_name").present?
    assert response.parsed_body.dig("error", "fields", "email_address").present?
    assert response.parsed_body.dig("error", "fields", "password").present?
  end

  test "signs in with normalized credentials and signs out" do
    user = users(:one)

    assert_difference("Session.count", 1) do
      post api_v1_session_url, params: {
        email_address: " #{user.email_address.upcase} ",
        password: "password"
      }, as: :json
    end

    assert_response :created
    assert_equal user.id, response.parsed_body.dig("user", "id")

    assert_difference("Session.count", -1) do
      delete api_v1_session_url, as: :json
    end

    assert_response :no_content

    get api_v1_session_url, as: :json
    assert_response :unauthorized
  end

  test "rejects invalid credentials" do
    assert_no_difference("Session.count") do
      post api_v1_session_url, params: {
        email_address: users(:one).email_address,
        password: "incorrect"
      }, as: :json
    end

    assert_response :unauthorized
    assert_equal "invalid_credentials", response.parsed_body.dig("error", "code")
  end

  test "requires authentication to read the current session" do
    get api_v1_session_url, as: :json

    assert_response :unauthorized
    assert_equal "authentication_required", response.parsed_body.dig("error", "code")
  end
end
