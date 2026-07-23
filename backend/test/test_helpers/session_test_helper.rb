module SessionTestHelper
  def sign_in_as(user)
    Current.session = user.sessions.create!

    ActionDispatch::TestRequest.create.cookie_jar.tap do |cookie_jar|
      cookie_jar.encrypted[:postframe_session] = Current.session.id
      cookies["postframe_session"] = cookie_jar[:postframe_session]
    end
  end

  def sign_out
    Current.session&.destroy!
    cookies.delete("postframe_session")
  end
end

ActiveSupport.on_load(:action_dispatch_integration_test) do
  include SessionTestHelper
end
