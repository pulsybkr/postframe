module Api
  module V1
    class StatusController < ApplicationController
      allow_unauthenticated_access

      def show
        ActiveRecord::Base.connection.select_value("SELECT 1")

        render json: {
          application: "postframe-api",
          status: "ok",
          database: "connected",
          storage: Rails.application.config.active_storage.service
        }
      rescue ActiveRecord::ActiveRecordError
        render json: {
          application: "postframe-api",
          status: "degraded",
          database: "unavailable"
        }, status: :service_unavailable
      end
    end
  end
end
