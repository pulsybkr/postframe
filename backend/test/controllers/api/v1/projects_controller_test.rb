require "test_helper"

class Api::V1::ProjectsControllerTest < ActiveSupport::TestCase
  test "uses the direct Cloudinary URL for stored media" do
    blob = Struct.new(:service_name, :url).new(
      "cloudinary",
      "https://res.cloudinary.com/example/image/upload/project.png"
    )
    attachment = Struct.new(:blob).new(blob)

    url = Api::V1::ProjectsController.new.send(:media_url, attachment)

    assert_equal "https://res.cloudinary.com/example/image/upload/project.png", url
  end
end
