require "test_helper"

class StatusTest < ActionDispatch::IntegrationTest
  test "reports that the API and database are available" do
    get "/api/v1/status"

    assert_response :success
    assert_equal "ok", response.parsed_body["status"]
    assert_equal "connected", response.parsed_body["database"]
  end
end
