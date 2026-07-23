require "test_helper"

class ProjectsTest < ActionDispatch::IntegrationTest
  setup { sign_in_as(users(:one)) }

  test "creates and lists the current user's projects" do
    assert_difference("Project.count", 1) do
      post api_v1_projects_url, params: { project: project_params(name: "Miniature YouTube") }, as: :json
    end

    assert_response :created
    project = response.parsed_body.fetch("project")
    assert_equal "Miniature YouTube", project.fetch("name")
    assert_match(/\A[A-Za-z0-9]{12}\z/, project.fetch("id"))
    assert_equal "landscape", project.dig("format", "id")
    assert_equal 1920, project.dig("format", "width")
    assert_equal "#ffffff", project.fetch("background_color")
    assert_nil project.fetch("image")

    get api_v1_projects_url, as: :json

    assert_response :success
    assert_equal [ "Miniature YouTube" ], response.parsed_body.fetch("projects").pluck("name")
  end

  test "updates and deletes only the current user's project" do
    project = users(:one).projects.create!(project_record_attributes(name: "Brouillon"))

    patch api_v1_project_url(project), params: { project: project_params(name: "Version finale", background_color: nil) }, as: :json

    assert_response :success
    assert_equal "Version finale", response.parsed_body.dig("project", "name")
    assert_nil response.parsed_body.dig("project", "background_color")

    assert_difference("Project.count", -1) do
      delete api_v1_project_url(project), as: :json
    end

    assert_response :no_content
  end

  test "does not expose another user's project" do
    private_project = users(:two).projects.create!(project_record_attributes(name: "Privé"))

    get api_v1_project_url(private_project), as: :json

    assert_response :not_found
    assert_equal "not_found", response.parsed_body.dig("error", "code")
  end

  test "validates the canvas and background color" do
    invalid_params = project_params(name: "Invalide").deep_merge(
      format: { width: 99 },
      background_color: "white"
    )

    assert_no_difference("Project.count") do
      post api_v1_projects_url, params: { project: invalid_params }, as: :json
    end

    assert_response :unprocessable_entity
    assert response.parsed_body.dig("error", "fields", "canvas_width").present?
    assert response.parsed_body.dig("error", "fields", "background_color").present?
  end

  test "does not expose the sequential database id" do
    project = users(:one).projects.create!(project_record_attributes(name: "Identifiant privé"))

    get api_v1_project_url(project.id), as: :json

    assert_response :not_found
  end

  test "accepts serialized Fabric canvas content from a multipart form" do
    fabric_content = { fabric: { version: "7.4.0", objects: [ { type: "i-text", text: "Bonjour" } ] } }

    post api_v1_projects_url, params: {
      project: project_params(name: "Composition").merge(content_json: fabric_content.to_json)
    }

    assert_response :created
    assert_equal "Bonjour", response.parsed_body.dig("project", "content", "fabric", "objects", 0, "text")
  end

  test "saves a transparent project with its rendered PNG" do
    project = users(:one).projects.create!(project_record_attributes(name: "Composition transparente"))
    rendered_image = Rack::Test::UploadedFile.new(StringIO.new("png-content"), "image/png", original_filename: "render.png")

    patch api_v1_project_url(project), params: {
      project: project_params(name: project.name, background_color: "transparent").merge(rendered_image: rendered_image)
    }

    assert_response :success
    assert_equal "transparent", response.parsed_body.dig("project", "background_color")
    assert_equal "render.png", response.parsed_body.dig("project", "rendered_image", "filename")
  end

  test "lists projects with locally stored images" do
    project = users(:one).projects.create!(project_record_attributes(name: "Image locale"))
    project.image.attach(io: StringIO.new("test-image"), filename: "visuel.png", content_type: "image/png")
    project.rendered_image.attach(io: StringIO.new("rendered-image"), filename: "visuel-final.png", content_type: "image/png")

    get api_v1_projects_url, as: :json

    assert_response :success
    image = response.parsed_body.fetch("projects").find { |item| item.fetch("id") == project.public_id }.fetch("image")
    assert_equal "visuel.png", image.fetch("filename")
    assert_match %r{http://www\.example\.com/rails/active_storage/blobs/}, image.fetch("url")
    rendered_image = response.parsed_body.fetch("projects").find { |item| item.fetch("id") == project.public_id }.fetch("rendered_image")
    assert_equal "visuel-final.png", rendered_image.fetch("filename")
  end

  private
    def project_params(name:, background_color: "#ffffff")
      {
        name: name,
        background_color: background_color,
        format: {
          id: "landscape",
          label: "Paysage",
          description: "YouTube ou présentation",
          width: 1920,
          height: 1080
        }
      }
    end

    def project_record_attributes(name:)
      {
        name: name,
        background_color: "#ffffff",
        content: { layers: [] },
        format_key: "landscape",
        format_label: "Paysage",
        format_description: "YouTube ou présentation",
        canvas_width: 1920,
        canvas_height: 1080
      }
    end
end
