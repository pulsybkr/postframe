module Authentication
  extend ActiveSupport::Concern

  SESSION_COOKIE = :postframe_session
  SESSION_DURATION = 30.days

  included do
    before_action :require_authentication
  end

  class_methods do
    def allow_unauthenticated_access(**options)
      skip_before_action :require_authentication, **options
    end
  end

  private
    def authenticated?
      resume_session.present?
    end

    def require_authentication
      resume_session || request_authentication
    end

    def resume_session
      Current.session ||= find_session_by_cookie
    end

    def find_session_by_cookie
      session_id = cookies.encrypted[SESSION_COOKIE]
      Session.includes(:user).find_by(id: session_id) if session_id
    end

    def request_authentication
      render json: {
        error: {
          code: "authentication_required",
          message: "Connectez-vous pour accéder à cette ressource."
        }
      }, status: :unauthorized
    end

    def start_new_session_for(user)
      user.sessions.create!(user_agent: request.user_agent, ip_address: request.remote_ip).tap do |new_session|
        Current.session = new_session
        cookies.encrypted[SESSION_COOKIE] = {
          value: new_session.id,
          expires: SESSION_DURATION.from_now,
          httponly: true,
          same_site: :lax,
          secure: Rails.env.production?
        }
      end
    end

    def terminate_session
      Current.session&.destroy
      Current.session = nil
      cookies.delete(SESSION_COOKIE, same_site: :lax, secure: Rails.env.production?)
    end
end
