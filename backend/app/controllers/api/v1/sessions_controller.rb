module Api
  module V1
    class SessionsController < BaseController
      allow_unauthenticated_access only: :create
      rate_limit to: 10, within: 3.minutes, only: :create, with: -> {
        render json: {
          error: {
            code: "rate_limited",
            message: "Trop de tentatives. Réessayez dans quelques minutes."
          }
        }, status: :too_many_requests
      }

      def show
        render json: { user: user_payload(Current.user) }
      end

      def create
        email_address = params[:email_address].to_s.strip.downcase
        user = User.authenticate_by(email_address: email_address, password: params[:password])

        if user
          terminate_session if Current.session
          start_new_session_for(user)
          render json: { user: user_payload(user) }, status: :created
        else
          render json: {
            error: {
              code: "invalid_credentials",
              message: "Email ou mot de passe incorrect."
            }
          }, status: :unauthorized
        end
      end

      def destroy
        terminate_session
        head :no_content
      end
    end
  end
end
