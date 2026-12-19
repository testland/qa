def before_all(context):
    context.api_base = context.config.userdata.get("api_base", "http://localhost:8000")
