module Api
  module V1
    class RegistrationsController < BaseController
      allow_unauthenticated_access
      rate_limit to: 5, within: 1.minute, only: :create, with: -> {
        render json: {
          error: {
            code: "rate_limited",
            message: "Trop de tentatives. Réessayez dans une minute."
          }
        }, status: :too_many_requests
      }

      def create
        user = User.new(registration_params)

        if user.save
          start_new_session_for(user)
          render json: { user: user_payload(user) }, status: :created
        else
          render json: validation_error_payload(user), status: :unprocessable_entity
        end
      end

      private
        def registration_params
          params.require(:user).permit(:first_name, :email_address, :password)
        end
    end
  end
end
