module Api
  module V1
    class ProjectsController < BaseController
      before_action :set_project, only: %i[show update destroy]

      def index
        render json: { projects: Current.user.projects.with_attached_image.with_attached_rendered_image.order(updated_at: :desc).map { |project| project_payload(project) } }
      end

      def show
        render json: { project: project_payload(@project) }
      end

      def create
        project = Current.user.projects.build(project_attributes)
        attach_image(project)

        if project.save
          render json: { project: project_payload(project) }, status: :created
        else
          render json: validation_error_payload(project), status: :unprocessable_entity
        end
      end

      def update
        should_remove_image = remove_image?
        @project.assign_attributes(project_attributes)
        attach_image(@project) unless should_remove_image

        if @project.save
          @project.image.purge if should_remove_image
          render json: { project: project_payload(@project) }
        else
          render json: validation_error_payload(@project), status: :unprocessable_entity
        end
      end

      def destroy
        @project.destroy!
        head :no_content
      end

      private
        def set_project
          @project = Current.user.projects.with_attached_image.with_attached_rendered_image.find_by!(public_id: params[:id])
        end

        def project_attributes
          attributes = params.require(:project).permit(
            :name,
            :background_color,
            :content_json,
            :image,
            :rendered_image,
            :remove_image,
            content: {},
            format: %i[id label description width height]
          )
          format = attributes.require(:format)

          project = {
            name: attributes[:name],
            format_key: format[:id],
            format_label: format[:label],
            format_description: format[:description],
            canvas_width: format[:width],
            canvas_height: format[:height]
          }
          project[:background_color] = attributes[:background_color] if attributes.key?(:background_color)
          project[:content] = parsed_content(attributes) if attributes.key?(:content) || attributes[:content_json].present?
          project
        end

        def parsed_content(attributes)
          return attributes[:content] if attributes.key?(:content)

          content = JSON.parse(attributes[:content_json])
          raise ActionController::BadRequest unless content.is_a?(Hash)

          content
        rescue JSON::ParserError
          raise ActionController::BadRequest
        end

        def attach_image(project)
          project.image.attach(params.dig(:project, :image)) if params.dig(:project, :image).present?
          project.rendered_image.attach(params.dig(:project, :rendered_image)) if params.dig(:project, :rendered_image).present?
        end

        def remove_image?
          ActiveModel::Type::Boolean.new.cast(params.dig(:project, :remove_image))
        end

        def project_payload(project)
          {
            id: project.public_id,
            name: project.name,
            format: {
              id: project.format_key,
              label: project.format_label,
              description: project.format_description,
              width: project.canvas_width,
              height: project.canvas_height
            },
            background_color: project.background_color,
            content: project.content,
            image: image_payload(project),
            rendered_image: rendered_image_payload(project),
            created_at: project.created_at.iso8601,
            updated_at: project.updated_at.iso8601
          }
        end

        def image_payload(project)
          return unless project.image.attached?

          {
            filename: project.image.filename.to_s,
            content_type: project.image.content_type,
            url: media_url(project.image)
          }
        end

        def rendered_image_payload(project)
          return unless project.rendered_image.attached?

          {
            filename: project.rendered_image.filename.to_s,
            content_type: project.rendered_image.content_type,
            url: media_url(project.rendered_image)
          }
        end

        def media_url(attachment)
          return attachment.blob.url if attachment.blob.service_name == "cloudinary"

          rails_blob_url(
            attachment,
            host: request.host,
            port: request.optional_port,
            protocol: request.protocol
          )
        end
    end
  end
end
