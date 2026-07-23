module Api
  module V1
    class BaseController < ApplicationController
      before_action :disable_cache

      rescue_from ActiveRecord::RecordNotFound do
        render json: {
          error: {
            code: "not_found",
            message: "Cette ressource est introuvable."
          }
        }, status: :not_found
      end

      rescue_from ActionController::BadRequest do
        render json: {
          error: {
            code: "invalid_request",
            message: "Les données envoyées sont invalides."
          }
        }, status: :bad_request
      end

      private
        def disable_cache
          response.headers["Cache-Control"] = "no-store"
        end

        def user_payload(user)
          {
            id: user.id,
            first_name: user.first_name,
            email: user.email_address
          }
        end

        def validation_error_payload(record)
          {
            error: {
              code: "validation_failed",
              message: "Vérifiez les informations saisies.",
              fields: record.errors.to_hash
            }
          }
        end
    end
  end
end
